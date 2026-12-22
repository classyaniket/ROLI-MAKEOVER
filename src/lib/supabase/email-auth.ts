import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/env';

/**
 * Stateless, server-only client (anon key) for sign-up, recovery and reset.
 *
 * The implicit flow is deliberate. With PKCE an emailed link only works in the
 * browser that requested it, so asking for a reset on a laptop and opening the
 * email on a phone fails. Nothing is persisted: tokens live for one request.
 */
export function getEmailAuthClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;
  return createClient(cfg.url, cfg.anonKey, {
    auth: {
      flowType: 'implicit',
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
