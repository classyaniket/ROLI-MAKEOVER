import { NextRequest } from 'next/server';
import { requireAdmin } from '@/lib/auth/admin';
import { getServiceClient } from '@/lib/supabase/admin';
import { logAdminAction } from '@/lib/audit';
import { dbErrorResponse, guardErrorMessage, jsonError, jsonOk } from '@/lib/api';
import { slugify, formatPrice } from '@/lib/format';
import { z } from 'zod';

export const dynamic = 'force-dynamic';

/**
 * Admin collection API: GET (list) / POST (create) / PATCH (reorder or
 * settings update). EVERY handler starts with requireAdmin() — the two-number
 * allowlist is enforced server-side regardless of the client.
 */

const categorySchema = z.object({
  name: z.string().trim().min(1).max(80),
  slug: z.string().trim().max(60).optional(),
  display_order: z.number().int().optional(),
  is_active: z.boolean().optional(),
});

const serviceSchema = z.object({
  category_id: z.string().uuid().nullable().optional(),
  name: z.string().trim().min(1).max(120),
  description: z.string().max(2000).optional(),
  price: z.number().min(0).max(99999999).nullable(),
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
});

const portfolioImageSchema = z.object({
  category_id: z.string().uuid().nullable().optional(),
  image_path: z.string().min(1).max(300),
  caption: z.string().max(300).optional(),
  display_order: z.number().int().optional(),
  is_active: z.boolean().optional(),
});

const reorderSchema = z.object({
  ids: z.array(z.string().uuid()).min(1).max(500),
});

const URL_KEYS = new Set(['google_maps_url', 'google_review_url', 'instagram_1', 'instagram_2']);
const TIME_KEYS = new Set(['opening_time', 'closing_time']);
const KNOWN_SETTINGS = new Set([
  'business_name',
  'logo_path',
  'headline',
  'tagline',
  'cta_label',
  'intro_heading',
  'intro_text',
  'footer_note',
  'hero_image_path',
  'artist_image_path',
  'artist_name',
  'artist_bio',
  'artist_role',
  'artist_experience',
  'location_line',
  'artist_image_position',
  'artist_image_zoom',
  'contact_phone',
  'address',
  'google_maps_url',
  'google_review_url',
  'whatsapp_booking_number',
  'opening_time',
  'closing_time',
  'instagram_1',
  'instagram_2',
]);

type Resource =
  | 'overview'
  | 'service-categories'
  | 'services'
  | 'portfolio-categories'
  | 'portfolio'
  | 'bookings'
  | 'reviews'
  | 'settings'
  | 'audit'
  | 'error-logs';

function parseResource(value: string): Resource | null {
  const allowed: Resource[] = [
    'overview',
    'service-categories',
    'services',
    'portfolio-categories',
    'portfolio',
    'bookings',
    'reviews',
    'settings',
    'audit',
    'error-logs',
  ];
  return allowed.includes(value as Resource) ? (value as Resource) : null;
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource: raw } = await params;
  const resource = parseResource(raw);
  if (!resource) return jsonError('Unknown resource.', 404);

  const admin = await requireAdmin();
  if (!admin.ok) return jsonError(guardErrorMessage(admin.error), admin.status);

  const svc = getServiceClient();
  if (!svc) return jsonError('Server storage/database is not configured.', 503);

  switch (resource) {
    case 'overview': {
      const [services, categories, portfolio, reviews, bookings] = await Promise.all([
        svc.from('services').select('id', { count: 'exact', head: true }),
        svc.from('service_categories').select('id', { count: 'exact', head: true }),
        svc.from('portfolio_images').select('id', { count: 'exact', head: true }),
        svc.from('website_reviews').select('id, status').eq('status', 'pending'),
        svc
          .from('booking_requests')
          .select('id, status')
          .order('created_at', { ascending: false })
          .limit(300),
      ]);
      const bookingRows = (bookings.data as { status: string }[]) ?? [];
      return jsonOk({
        counts: {
          services: services.count ?? 0,
          categories: categories.count ?? 0,
          portfolio: portfolio.count ?? 0,
          reviewsPending: (reviews.data as unknown[])?.length ?? 0,
          bookingsNew: bookingRows.filter((b) => b.status === 'new').length,
          bookingsTotal: bookingRows.length,
        },
        recentBookings: bookingRows.slice(0, 5),
      });
    }
    case 'service-categories': {
      const { data, error } = await svc
        .from('service_categories')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ categories: data ?? [] });
    }
    case 'services': {
      const { data, error } = await svc
        .from('services')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ services: data ?? [] });
    }
    case 'portfolio-categories': {
      const { data, error } = await svc
        .from('portfolio_categories')
        .select('*')
        .order('display_order', { ascending: true });
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ categories: data ?? [] });
    }
    case 'portfolio': {
      const { data, error } = await svc
        .from('portfolio_images')
        .select('*')
        .order('display_order', { ascending: true })
        .order('created_at', { ascending: true });
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ images: data ?? [] });
    }
    case 'bookings': {
      const { data, error } = await svc
        .from('booking_requests')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ bookings: data ?? [] });
    }
    case 'reviews': {
      const { data, error } = await svc
        .from('website_reviews')
        .select('*, review_photos(id, image_path)')
        .order('created_at', { ascending: false })
        .limit(300);
      if (error) return dbErrorResponse(`admin:${resource}`, error);

      // Photos live in a private bucket — hand the dashboard short-lived
      // signed URLs (1 hour) so pending review photos stay non-public.
      const rows = (data ?? []) as {
        review_photos?: { id: string; image_path: string }[];
        [key: string]: unknown;
      }[];
      const reviews = await Promise.all(
        rows.map(async (row) => {
          const photos = await Promise.all(
            (row.review_photos ?? []).map(async (photo) => {
              const { data: signed } = await svc.storage
                .from('review-photos')
                .createSignedUrl(photo.image_path, 3600);
              return { ...photo, url: signed?.signedUrl ?? null };
            }),
          );
          return { ...row, review_photos: photos };
        }),
      );
      return jsonOk({ reviews });
    }
    case 'settings': {
      const { data, error } = await svc.from('site_settings').select('key, value');
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      const settings: Record<string, string> = {};
      for (const row of (data ?? []) as { key: string; value: unknown }[]) {
        settings[row.key] = typeof row.value === 'string' ? row.value : String(row.value ?? '');
      }
      return jsonOk({ settings });
    }
    case 'audit': {
      const { data, error } = await svc
        .from('admin_audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      return jsonOk({ entries: data ?? [] });
    }
    case 'error-logs': {
      const { data, error } = await svc
        .from('error_logs')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(200);
      if (error) return dbErrorResponse('admin:error-logs', error);
      return jsonOk({ logs: data ?? [] });
    }
    default:
      return jsonError('Unknown resource.', 404);
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource: raw } = await params;
  const resource = parseResource(raw);
  if (!resource) return jsonError('Unknown resource.', 404);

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

  switch (resource) {
    case 'service-categories':
    case 'portfolio-categories': {
      const parsed = categorySchema.safeParse(body);
      if (!parsed.success) return jsonError('Category needs a valid name.', 422);
      const table =
        resource === 'service-categories' ? 'service_categories' : 'portfolio_categories';
      const slug = parsed.data.slug ? slugify(parsed.data.slug) : slugify(parsed.data.name);
      const { data, error } = await svc
        .from(table)
        .insert({
          name: parsed.data.name,
          slug: slug || `cat-${Date.now()}`,
          display_order: parsed.data.display_order ?? 0,
          is_active: parsed.data.is_active ?? true,
        })
        .select()
        .single();
      if (error) {
        if (error.code === '23505') return jsonError('That category already exists.', 400);
        return dbErrorResponse(
          `admin create:${resource}`,
          error,
          400,
          'Could not save. Please check the details and try again.',
        );
      }
      await logAdminAction({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: 'create',
        entity: table,
        entityId: data.id,
        details: { name: parsed.data.name },
      });
      return jsonOk({ item: data });
    }
    case 'services': {
      const parsed = serviceSchema.safeParse(body);
      if (!parsed.success) return jsonError('Please provide a valid service.', 422);
      const { data, error } = await svc
        .from('services')
        .insert({
          category_id: parsed.data.category_id ?? null,
          name: parsed.data.name,
          description: parsed.data.description ?? '',
          price: parsed.data.price,
          duration_minutes: parsed.data.duration_minutes ?? null,
          image_path: parsed.data.image_path ?? null,
          is_active: parsed.data.is_active ?? true,
          display_order: parsed.data.display_order ?? 0,
        })
        .select()
        .single();
      if (error)
        return dbErrorResponse(
          `admin create:${resource}`,
          error,
          400,
          'Could not save. Please check the details and try again.',
        );
      await logAdminAction({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: 'create',
        entity: 'services',
        entityId: data.id,
        details: {
          name: parsed.data.name,
          price: parsed.data.price == null ? 'Contact for details' : formatPrice(parsed.data.price),
        },
      });
      return jsonOk({ item: data });
    }
    case 'portfolio': {
      const parsed = portfolioImageSchema.safeParse(body);
      if (!parsed.success) return jsonError('Please provide a valid portfolio image.', 422);
      const { data, error } = await svc
        .from('portfolio_images')
        .insert({
          category_id: parsed.data.category_id ?? null,
          image_path: parsed.data.image_path,
          caption: parsed.data.caption ?? '',
          display_order: parsed.data.display_order ?? 0,
          is_active: parsed.data.is_active ?? true,
        })
        .select()
        .single();
      if (error)
        return dbErrorResponse(
          `admin create:${resource}`,
          error,
          400,
          'Could not save. Please check the details and try again.',
        );
      await logAdminAction({
        adminUserId: admin.userId,
        adminEmail: admin.email,
        action: 'create',
        entity: 'portfolio_images',
        entityId: data.id,
        details: { caption: parsed.data.caption ?? '' },
      });
      return jsonOk({ item: data });
    }
    default:
      return jsonError('This resource does not support create.', 405);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ resource: string }> },
) {
  const { resource: raw } = await params;
  const resource = parseResource(raw);
  if (!resource) return jsonError('Unknown resource.', 404);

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

  // ── Settings update (partial, key-validated) ──────────────────────────────
  if (resource === 'settings') {
    if (typeof body !== 'object' || body === null)
      return jsonError('Invalid settings payload.', 422);
    const entries = Object.entries(body as Record<string, unknown>);
    if (entries.length === 0) return jsonError('No settings provided.', 422);

    const changedKeys: string[] = [];
    for (const [key, rawValue] of entries) {
      if (!KNOWN_SETTINGS.has(key)) return jsonError(`Unknown setting: ${key}`, 422);
      if (typeof rawValue !== 'string') return jsonError(`Setting ${key} must be a string.`, 422);
      const value = rawValue.trim();

      if (URL_KEYS.has(key) && value && !/^https?:\/\/\S+$/.test(value)) {
        return jsonError(`${key} must be a valid http(s) URL.`, 422);
      }
      if (TIME_KEYS.has(key) && value && !/^([01]\d|2[0-3]):[0-5]\d$/.test(value)) {
        return jsonError(`${key} must be a time like 22:00, or empty.`, 422);
      }
      if (key === 'whatsapp_booking_number' && value) {
        const { normalizeWhatsAppNumber } = await import('@/lib/whatsapp');
        const normalized = normalizeWhatsAppNumber(value);
        if (!normalized) {
          return jsonError(
            'WhatsApp number must be a valid phone number in international format.',
            422,
          );
        }
      }
      if (value.length > 2000) return jsonError(`${key} is too long.`, 422);
    }

    for (const [key, rawValue] of entries) {
      let value = (rawValue as string).trim();
      if (key === 'whatsapp_booking_number' && value) {
        const { normalizeWhatsAppNumber } = await import('@/lib/whatsapp');
        value = normalizeWhatsAppNumber(value) ?? '';
      }
      const { error } = await svc
        .from('site_settings')
        .upsert({ key, value, updated_by: admin.email }, { onConflict: 'key' });
      if (error) return dbErrorResponse(`admin:${resource}`, error);
      changedKeys.push(key);
    }

    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'update_settings',
      entity: 'site_settings',
      details: { keys: changedKeys },
    });
    return jsonOk({ keys: changedKeys });
  }

  // ── Reorder ───────────────────────────────────────────────────────────────
  const TABLES: Partial<Record<Resource, string>> = {
    'service-categories': 'service_categories',
    services: 'services',
    'portfolio-categories': 'portfolio_categories',
    portfolio: 'portfolio_images',
  };
  const table = TABLES[resource];
  if (table) {
    const parsed = reorderSchema.safeParse(body);
    if (!parsed.success) return jsonError('Expected an ordered list of ids.', 422);

    for (const [index, id] of parsed.data.ids.entries()) {
      const { error } = await svc.from(table).update({ display_order: index }).eq('id', id);
      if (error) return dbErrorResponse(`admin:${resource}`, error);
    }
    await logAdminAction({
      adminUserId: admin.userId,
      adminEmail: admin.email,
      action: 'reorder',
      entity: table,
      details: { count: parsed.data.ids.length },
    });
    return jsonOk({ count: parsed.data.ids.length });
  }

  return jsonError('This resource does not support PATCH.', 405);
}
