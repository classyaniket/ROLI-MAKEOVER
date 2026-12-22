import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getServiceClient } from '@/lib/supabase/admin';
import { logAdminAction } from '@/lib/audit';
import { dbErrorResponse, guardErrorMessage, jsonError, jsonOk } from '@/lib/api';
import { canTransitionReview, isReviewStatus } from '@/lib/review-moderation';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

/**
 * Admin item API: PATCH (update / moderate / status) and DELETE.
 * Every handler begins with requireAdmin() — server-side allowlist enforced.
 */

const uuidSchema = z.string().uuid();

const servicePatchSchema = z
  .object({
    category_id: z.string().uuid().nullable().optional(),
    name: z.string().trim().min(1).max(120).optional(),
    description: z.string().max(2000).optional(),
    price: z.number().min(0).max(99999999).nullable().optional(),
    duration_minutes: z
      .number()
      .int()
      .positive()
      .max(24 * 60)
      .nullable()
      .optional(),
    image_path: z.string().max(300).nullable().optional(),
    is_active: z.boolean().optional(),
    display_order: z.number().int().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No changes provided.' });

const categoryPatchSchema = z
  .object({
    name: z.string().trim().min(1).max(80).optional(),
    is_active: z.boolean().optional(),
    display_order: z.number().int().optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No changes provided.' });

const portfolioPatchSchema = z
  .object({
    category_id: z.string().uuid().nullable().optional(),
    caption: z.string().max(300).optional(),
    is_active: z.boolean().optional(),
    display_order: z.number().int().optional(),
    image_path: z.string().min(1).max(300).optional(),
  })
  .refine((v) => Object.keys(v).length > 0, { message: 'No changes provided.' });

const reviewPatchSchema = z
  .object({
    status: z.enum(['pending', 'approved', 'rejected', 'hidden']).optional(),
    is_featured: z.boolean().optional(),
  })
  .refine((v) => v.status !== undefined || v.is_featured !== undefined, {
    message: 'No changes provided.',
  });

const bookingPatchSchema = z.object({
  status: z.enum(['new', 'contacted', 'accepted', 'declined', 'completed']),
});

const TABLES: Record<string, string> = {
  services: 'services',
  'service-categories': 'service_categories',
  portfolio: 'portfolio_images',
  'portfolio-categories': 'portfolio_categories',
};

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ resource: string; id: string }> },
) {
  const { resource, id } = await params;
  if (!uuidSchema.safeParse(id).success) return jsonError('Invalid id.', 422);

  const admin = await requireAdmin();
  if (!admin.ok) return jsonError(guardErrorMessage(admin.error), admin.status);

  const svc = getServiceClient();
  if (!svc) return jsonError('Server storage/database is not configured.', 503);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid request body.', 400);
  }

  // ── Review moderation ─────────────────────────────────────────────────────
  if (resource === 'reviews') {
    const parsed = reviewPatchSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid review update.', 422);

    const { data: existing, error: fetchError } = await svc
      .from('website_reviews')
      .select('id, status, is_featured')
      .eq('id', id)
      .maybeSingle();
    if (fetchError || !existing) return jsonError('Review not found.', 404);

    if (parsed.data.status && !canTransitionReview(existing.status, parsed.data.status)) {
      return jsonError(
        `Cannot move a review from “${existing.status}” to “${parsed.data.status}”.`,
        422,
      );
    }
    if (parsed.data.status && !isReviewStatus(parsed.data.status)) {
      return jsonError('Invalid status.', 422);
    }

    const update: Record<string, unknown> = { ...parsed.data };
    if (parsed.data.status && parsed.data.status !== existing.status) {
      update.moderated_at = new Date().toISOString();
      update.moderated_by = admin.email;
    }

    const { error } = await svc.from('website_reviews').update(update).eq('id', id);
    if (error) return dbErrorResponse(`admin:${resource}`, error);

    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: parsed.data.status ? `review_${parsed.data.status}` : 'review_feature',
      entity: 'website_reviews',
      entityId: id,
      details: { from: existing.status, to: parsed.data.status ?? existing.status },
    });
    return jsonOk({});
  }

  // ── Booking status ────────────────────────────────────────────────────────
  if (resource === 'bookings') {
    const parsed = bookingPatchSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid booking status.', 422);

    const { data: existing } = await svc
      .from('booking_requests')
      .select('id, status')
      .eq('id', id)
      .maybeSingle();
    if (!existing) return jsonError('Request not found.', 404);

    const { error } = await svc
      .from('booking_requests')
      .update({ status: parsed.data.status })
      .eq('id', id);
    if (error) return dbErrorResponse(`admin:${resource}`, error);

    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'booking_status',
      entity: 'booking_requests',
      entityId: id,
      details: { from: existing.status, to: parsed.data.status },
    });
    return jsonOk({});
  }

  // ── Content tables ────────────────────────────────────────────────────────
  const table = TABLES[resource];
  if (!table) return jsonError('Unknown resource.', 404);

  let update: Record<string, unknown>;
  if (resource === 'services') {
    const parsed = servicePatchSchema.safeParse(body);
    if (!parsed.success)
      return jsonError(parsed.error.issues[0]?.message ?? 'Invalid update.', 422);
    update = parsed.data;
  } else if (resource === 'portfolio') {
    const parsed = portfolioPatchSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid update.', 422);
    update = parsed.data;
  } else {
    const parsed = categoryPatchSchema.safeParse(body);
    if (!parsed.success) return jsonError('Invalid update.', 422);
    update = parsed.data;
  }

  const { data, error } = await svc
    .from(table)
    .update(update)
    .eq('id', id)
    .select('id')
    .maybeSingle();
  if (error) return dbErrorResponse(`admin:${resource}`, error);
  if (!data) return jsonError('Not found.', 404);

  await logAdminAction({
    adminUserId: admin.userId,
    adminEmail: admin.email,
    action: 'update',
    entity: table,
    entityId: id,
    details: { fields: Object.keys(update) },
  });
  return jsonOk({});
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ resource: string; id: string }> },
) {
  const { resource, id } = await params;
  if (!uuidSchema.safeParse(id).success) return jsonError('Invalid id.', 422);

  const admin = await requireAdmin();
  if (!admin.ok) return jsonError(guardErrorMessage(admin.error), admin.status);

  const svc = getServiceClient();
  if (!svc) return jsonError('Server storage/database is not configured.', 503);

  // Review deletion also removes stored photos (private bucket).
  if (resource === 'reviews') {
    const { data: photos } = await svc
      .from('review_photos')
      .select('image_path')
      .eq('review_id', id);

    const { error } = await svc.from('website_reviews').delete().eq('id', id);
    if (error) return dbErrorResponse(`admin:${resource}`, error);

    const paths = ((photos ?? []) as { image_path: string }[]).map((p) => p.image_path);
    if (paths.length > 0) {
      await svc.storage
        .from('review-photos')
        .remove(paths)
        .catch(() => undefined);
    }

    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'delete',
      entity: 'website_reviews',
      entityId: id,
      details: { photos: paths.length },
    });
    return jsonOk({});
  }

  if (resource === 'bookings') {
    const { error } = await svc.from('booking_requests').delete().eq('id', id);
    if (error) return dbErrorResponse(`admin:${resource}`, error);
    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'delete',
      entity: 'booking_requests',
      entityId: id,
    });
    return jsonOk({});
  }

  const table = TABLES[resource];
  if (!table) return jsonError('Unknown resource.', 404);

  const { data, error } = await svc.from(table).delete().eq('id', id).select('id').maybeSingle();
  if (error) return dbErrorResponse(`admin:${resource}`, error);
  if (!data) return jsonError('Not found.', 404);

  await logAdminAction({
    adminUserId: admin.userId,
    adminEmail: admin.email,
    action: 'delete',
    entity: table,
    entityId: id,
  });
  return jsonOk({});
}
