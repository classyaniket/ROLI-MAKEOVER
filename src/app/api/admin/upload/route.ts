import { NextRequest } from 'next/server';
import { randomUUID } from 'node:crypto';
import { requireAdmin } from '@/lib/auth/admin';
import { getServiceClient } from '@/lib/supabase/admin';
import { getSupabaseConfig } from '@/lib/env';
import { logAdminAction } from '@/lib/audit';
import { logDbError } from '@/lib/errors';
import { guardErrorMessage, jsonError, jsonOk } from '@/lib/api';

export const dynamic = 'force-dynamic';

const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const ACCEPTED: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
};
const SCOPES = new Set(['hero', 'logo', 'artist', 'service', 'portfolio']);

/**
 * Admin-only image upload → public `site-media` bucket.
 * Validates type/size, generates a safe random filename (no user-controlled
 * paths), and returns the storage path for the caller to save in settings/rows.
 */
export async function POST(request: NextRequest): Promise<Response> {
  const admin = await requireAdmin();
  if (!admin.ok) return jsonError(guardErrorMessage(admin.error), admin.status);

  if (!getSupabaseConfig().serviceConfigured) {
    return jsonError('Server uploads are not configured.', 503);
  }

  const svc = getServiceClient();
  if (!svc) return jsonError('Server uploads are not configured.', 503);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return jsonError('Invalid form data.', 400);
  }

  const scope = String(form.get('scope') ?? '');
  if (!SCOPES.has(scope)) return jsonError('Invalid upload scope.', 422);

  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) {
    return jsonError('Please choose an image file.', 422);
  }
  if (file.size > MAX_BYTES) return jsonError('Image must be 5 MB or smaller.', 422);
  if (!ACCEPTED[file.type]) return jsonError('Image must be JPEG, PNG or WebP.', 422);
  if (file.name.includes('..') || file.name.includes('/') || file.name.includes('\\')) {
    return jsonError('Invalid filename.', 422);
  }

  const ext = ACCEPTED[file.type];
  const path = `${scope}/${randomUUID()}.${ext}`;
  const buffer = Buffer.from(await file.arrayBuffer());

  const { error } = await svc.storage
    .from('site-media')
    .upload(path, buffer, { contentType: file.type, upsert: false });

  if (error) {
    await logDbError('admin upload failed', error, {
      category: 'admin',
      path: '/api/admin/upload',
      method: 'POST',
    });
    return jsonError('Upload failed. Please try a different image.', 500);
  }

  const { data: publicUrl } = svc.storage.from('site-media').getPublicUrl(path);

  await logAdminAction({
    adminUserId: admin.userId,
    adminEmail: admin.email,
    action: 'upload',
    entity: 'storage/site-media',
    details: { scope, path },
  });

  return jsonOk({ path, url: publicUrl.publicUrl });
}
