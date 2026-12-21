import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/env';

/**
 * Server-only client using the service-role key. It bypasses RLS by design,
 * which is why it must ONLY ever be imported from server code (route handlers,
 * server components) — never from client components.
 *
 * Returns null when the key is missing; callers must handle that explicitly
 * (admin APIs answer 503 with setup guidance rather than failing open).
 */
export function getServiceClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.serviceConfigured) return null;

  return createClient(cfg.url, cfg.serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
