import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { cookies } from 'next/headers';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/env';
import { SESSION_COOKIE_OPTIONS } from '@/lib/supabase/cookies';

/**
 * Cookie-aware Supabase client for Server Components, Route Handlers and
 * Server Actions. Returns null when Supabase is not configured.
 *
 * Auth sessions live in httpOnly cookies refreshed by middleware; this client
 * only reads/writes them through the standard @supabase/ssr contract.
 */
export async function getServerClient(): Promise<SupabaseClient | null> {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;

  const cookieStore = await cookies();

  return createServerClient(cfg.url, cfg.anonKey, {
    cookieOptions: SESSION_COOKIE_OPTIONS,
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options));
        } catch {
          // Called from a Server Component — middleware refreshes sessions instead.
        }
      },
    },
  });
}
