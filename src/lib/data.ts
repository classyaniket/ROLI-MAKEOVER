import { getServiceClient } from '@/lib/supabase/admin';
import { getSupabaseConfig } from '@/lib/env';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getDefaultSettings, type Settings, type SettingKey } from '@/lib/settings';
import { logDbError } from '@/lib/errors';

/**
 * Anon client without a user context — used for public reads in Server
 * Components (services, portfolio, approved reviews, settings).
 * Public readability is granted explicitly via RLS SELECT policies.
 */
function getPublicReadClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;
  return createClient(cfg.url, cfg.anonKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Storage public URL for a stored object path (or pass-through for URLs/paths). */
export function storagePublicUrl(path: string | null | undefined, bucket = 'site-media'): string {
  if (!path) return '';
  if (/^(https?:|\/)/.test(path)) return path;
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return '';
  return `${cfg.url}/storage/v1/object/public/${bucket}/${path}`;
}

export interface ServiceCategoryRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
}

export interface ServiceRow {
  id: string;
  category_id: string | null;
  name: string;
  description: string;
  /** null until the salon publishes a price → shown as “Contact for details”. */
  price: number | null;
  duration_minutes: number | null;
  image_path: string | null;
  is_active: boolean;
  display_order: number;
}

export interface PortfolioCategoryRow {
  id: string;
  name: string;
  slug: string;
  display_order: number;
  is_active: boolean;
}

export interface PortfolioImageRow {
  id: string;
  category_id: string | null;
  image_path: string;
  caption: string;
  display_order: number;
  is_active: boolean;
}

export interface ReviewPhotoRow {
  id: string;
  image_path: string;
}

export interface ReviewRow {
  id: string;
  display_name: string;
  rating: number;
  feedback: string;
  service_name: string | null;
  status: string;
  is_featured: boolean;
  created_at: string;
  review_photos?: ReviewPhotoRow[];
}

export interface SiteSettingsResult {
  settings: Settings;
  configured: boolean;
}

/** Site settings merged over defaults. Missing DB rows fall back to defaults. */
export async function getSiteSettings(): Promise<SiteSettingsResult> {
  const settings = getDefaultSettings();
  const client = getPublicReadClient();
  if (!client) return { settings, configured: false };

  const { data, error } = await client.from('site_settings').select('key, value');
  if (error || !data) {
    if (error) await logDbError('site settings read failed', error);
    return { settings, configured: true };
  }

  for (const row of data as { key: string; value: unknown }[]) {
    if (row.key in settings) {
      settings[row.key as SettingKey] =
        typeof row.value === 'string' ? row.value : String(row.value ?? '');
    }
  }
  return { settings, configured: true };
}

export async function getServiceCategories(): Promise<ServiceCategoryRow[]> {
  const client = getPublicReadClient();
  if (!client) return [];
  const { data, error } = await client
    .from('service_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) await logDbError('service_categories read failed', error);
  return (data as ServiceCategoryRow[]) ?? [];
}

export async function getActiveServices(): Promise<ServiceRow[]> {
  const client = getPublicReadClient();
  if (!client) return [];
  const { data, error } = await client
    .from('services')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) await logDbError('services read failed', error);
  return (data as ServiceRow[]) ?? [];
}

export async function getPortfolioCategories(): Promise<PortfolioCategoryRow[]> {
  const client = getPublicReadClient();
  if (!client) return [];
  const { data, error } = await client
    .from('portfolio_categories')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) await logDbError('portfolio_categories read failed', error);
  return (data as PortfolioCategoryRow[]) ?? [];
}

export async function getActivePortfolio(): Promise<PortfolioImageRow[]> {
  const client = getPublicReadClient();
  if (!client) return [];
  const { data, error } = await client
    .from('portfolio_images')
    .select('*')
    .eq('is_active', true)
    .order('display_order', { ascending: true });
  if (error) await logDbError('portfolio_images read failed', error);
  return (data as PortfolioImageRow[]) ?? [];
}

/** Approved reviews only, with photos. Pending/rejected/hidden never leak. */
export async function getApprovedReviews(limit = 50): Promise<ReviewRow[]> {
  const client = getPublicReadClient();
  if (!client) return [];

  const { data, error } = await client
    .from('website_reviews')
    .select('*, review_photos(id, image_path)')
    .eq('status', 'approved')
    .order('is_featured', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error || !data) {
    if (error) await logDbError('approved reviews read failed', error);
    return [];
  }
  return data as ReviewRow[];
}

/**
 * Signed URLs for approved review photos (private bucket). Uses the service
 * role on the server; returns an empty map when unavailable.
 */
export async function getReviewPhotoUrls(
  review: ReviewRow,
): Promise<{ path: string; url: string }[]> {
  const photos = review.review_photos ?? [];
  if (photos.length === 0) return [];

  const svc = getServiceClient();
  if (!svc) return [];

  const signed = await Promise.all(
    photos.map(async (photo) => {
      const { data } = await svc.storage
        .from('review-photos')
        .createSignedUrl(photo.image_path, 60 * 60 * 24 * 7);
      return data?.signedUrl ? { path: photo.image_path, url: data.signedUrl } : null;
    }),
  );

  return signed.filter((p): p is { path: string; url: string } => p !== null);
}
