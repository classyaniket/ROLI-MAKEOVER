import { NextRequest } from 'next/server';
import { reviewFormSchema, firstZodError } from '@/lib/validation';
import { getServiceClient } from '@/lib/supabase/admin';
import { rateLimit } from '@/lib/rate-limit';
import { jsonError, jsonOk } from '@/lib/api';
import { logDbError } from '@/lib/errors';
import { getClientIp } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const RATE = { limit: 5, windowMs: 60 * 60 * 1000 }; // 5 reviews / hour / IP
const MAX_PHOTOS = 3;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;
const ACCEPTED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};

function randomId(): string {
  return crypto.randomUUID();
}

/**
 * Public review submission (no account required).
 *
 * - Every review is stored as status 'pending' — never publicly visible
 *   until an admin approves it.
 * - Photos go to the PRIVATE review-photos bucket (served later via signed
 *   URLs only after approval).
 * - Rate-limited + honeypot-protected + consent enforced.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const ip = getClientIp(request.headers);
  const limited = rateLimit(`review:${ip}`, RATE);
  if (!limited.ok) {
    return jsonError('Too many requests. Please try again later.', 429, {
      retryAfter: limited.retryAfter,
    });
  }

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError('Invalid request body.', 400);
  }

  const parsed = reviewFormSchema.safeParse({
    displayName: form.get('displayName') ?? '',
    rating: form.get('rating') ?? '',
    feedback: form.get('feedback') ?? '',
    serviceName: form.get('serviceName') ?? '',
    consent: form.get('consent') === 'true',
    website: form.get('website') ?? '',
  });

  if (!parsed.success) {
    return jsonError(firstZodError(parsed.error), 422);
  }

  const input = parsed.data;

  // Honeypot → silent drop.
  if (input.website) {
    return jsonOk({ id: null });
  }

  const photos = form.getAll('photos').filter((p): p is File => p instanceof File && p.size > 0);
  if (photos.length > MAX_PHOTOS) {
    return jsonError(`You can attach up to ${MAX_PHOTOS} photos.`, 422);
  }
  for (const photo of photos) {
    if (!ACCEPTED[photo.type]) return jsonError('Photos must be JPEG, PNG or WebP.', 422);
    if (photo.size > MAX_PHOTO_BYTES) return jsonError('Each photo must be 2 MB or smaller.', 422);
  }

  const svc = getServiceClient();
  if (!svc) {
    return jsonError('The review system is not configured yet. Please try again later.', 503);
  }

  // Optional: attach to the signed-in customer's account.
  let userId: string | null = null;
  try {
    const { getServerClient } = await import('@/lib/supabase/server');
    const serverClient = await getServerClient();
    if (serverClient) {
      const {
        data: { user },
      } = await serverClient.auth.getUser();
      userId = user?.id ?? null;
    }
  } catch {
    // Guest review.
  }

  const { data: review, error: insertError } = await svc
    .from('website_reviews')
    .insert({
      user_id: userId,
      display_name: input.displayName.trim(),
      rating: input.rating,
      feedback: input.feedback.trim(),
      service_name: input.serviceName?.trim() || null,
      status: 'pending', // always — approval happens in the admin dashboard
      consent: true,
    })
    .select('id')
    .single();

  if (insertError || !review) {
    await logDbError('review insert failed', insertError, { path: '/api/reviews', method: 'POST' });
    return jsonError('We could not save your review. Please try again.', 500);
  }

  // Upload photos to the private bucket (only readable after approval).
  const uploaded: string[] = [];
  try {
    for (const photo of photos) {
      const ext = ACCEPTED[photo.type];
      const path = `${review.id}/${randomId()}.${ext}`;
      const buffer = Buffer.from(await photo.arrayBuffer());
      const { error: uploadError } = await svc.storage
        .from('review-photos')
        .upload(path, buffer, { contentType: photo.type, upsert: false });
      if (uploadError) throw uploadError;
      uploaded.push(path);
    }

    if (uploaded.length > 0) {
      const { error: photoError } = await svc
        .from('review_photos')
        .insert(uploaded.map((path) => ({ review_id: review.id, image_path: path })));
      if (photoError) throw photoError;
    }
  } catch (err) {
    // Best-effort cleanup so we never leave orphaned private files.
    if (uploaded.length > 0) {
      await svc.storage
        .from('review-photos')
        .remove(uploaded)
        .catch(() => undefined);
    }
    try {
      await svc.from('website_reviews').delete().eq('id', review.id);
    } catch {
      // best-effort cleanup only
    }
    await logDbError('review photo handling failed', err, { path: '/api/reviews', method: 'POST' });
    return jsonError('We could not save your photos. Please try again without them.', 500);
  }

  return jsonOk({ id: review.id, status: 'pending' });
}
