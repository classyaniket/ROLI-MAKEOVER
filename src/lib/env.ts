/**
 * Central environment accessor. Keeps every Supabase touchpoint consistent and
 * lets the app degrade gracefully (with clear admin-facing hints) when the
 * database/auth provider has not been configured yet.
 */

export interface SupabaseConfig {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  /** True when URL + anon key are present — i.e. the app can talk to Supabase. */
  configured: boolean;
  /** True when the server-side service role key is also available. */
  serviceConfigured: boolean;
}

export function getSupabaseConfig(): SupabaseConfig {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';

  const configured = Boolean(url && anonKey && /^https?:\/\//.test(url));

  return {
    url,
    anonKey,
    serviceRoleKey,
    configured,
    serviceConfigured: configured && Boolean(serviceRoleKey),
  };
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig().configured;
}

export function getSiteUrl(): string {
  return process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';
}
