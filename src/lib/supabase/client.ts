'use client';

import { createBrowserClient } from '@supabase/ssr';
import type { SupabaseClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from '@/lib/env';

let browserClient: SupabaseClient | null = null;

/**
 * Browser-side Supabase client (anon key only — never the service role key).
 * Returns null when the project is not configured yet so UI can show a
 * clear "not configured" state instead of failing silently.
 */
export function getBrowserClient(): SupabaseClient | null {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) return null;
  if (!browserClient) {
    browserClient = createBrowserClient(cfg.url, cfg.anonKey);
  }
  return browserClient;
}
