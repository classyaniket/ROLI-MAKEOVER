import { getServerClient } from '@/lib/supabase/server';
import { getServiceClient } from '@/lib/supabase/admin';
import { phoneMatchesAllowlist } from '@/lib/phone';
import { getSupabaseConfig } from '@/lib/env';

export type AdminGuardError =
  'not_configured' | 'unauthenticated' | 'forbidden' | 'service_unavailable';

export type AdminGuardResult =
  | { ok: true; userId: string; phone: string }
  | { ok: false; error: AdminGuardError; status: 401 | 403 | 503 };

export interface AllowlistRow {
  phone_e164: string;
  is_active: boolean;
}

/**
 * Pure allowlist evaluation — the single source of truth for "may this phone
 * act as an admin?". Used by requireAdmin() and covered directly by tests.
 */
export function isAllowlisted(phone: string | null | undefined, rows: AllowlistRow[]): boolean {
  const active = rows.filter((r) => r.is_active).map((r) => r.phone_e164);
  return phoneMatchesAllowlist(phone, active);
}

/**
 * Load the admin allowlist (server-side only, service role).
 * Returns null when the service key or database is unavailable.
 */
export async function loadAllowlist(): Promise<AllowlistRow[] | null> {
  const svc = getServiceClient();
  if (!svc) return null;

  const { data, error } = await svc.from('admin_allowlist').select('phone_e164, is_active');

  if (error || !data) return null;
  return data as AllowlistRow[];
}

/**
 * THE server-side admin gate. Every admin route, API endpoint and data
 * mutation must call this. Client-side checks are convenience only.
 *
 * Flow:
 *  1. Supabase must be configured (else 503 + setup guidance).
 *  2. Valid auth session required (phone OTP via Supabase Auth).
 *  3. The session's phone must appear in the `admin_allowlist` table —
 *     checked inside the database (security-definer RPC) with a direct
 *     service-role allowlist read as fallback. Exactly two numbers are seeded;
 *     no self-registration path exists.
 */
export async function requireAdmin(): Promise<AdminGuardResult> {
  const cfg = getSupabaseConfig();
  if (!cfg.configured) {
    return { ok: false, error: 'not_configured', status: 503 };
  }

  const supabase = await getServerClient();
  if (!supabase) {
    return { ok: false, error: 'not_configured', status: 503 };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { ok: false, error: 'unauthenticated', status: 401 };
  }

  // Primary check: runs inside Postgres against admin_allowlist (RLS-safe,
  // security definer — sees the allowlist without exposing it to clients).
  try {
    const { data: isAdmin, error } = await supabase.rpc('is_admin');
    if (!error && typeof isAdmin === 'boolean') {
      return isAdmin
        ? { ok: true, userId: user.id, phone: user.phone ?? '' }
        : { ok: false, error: 'forbidden', status: 403 };
    }
  } catch {
    // Fall through to the service-role check below.
  }

  // Fallback / defence-in-depth: direct server-side allowlist read.
  const rows = await loadAllowlist();
  if (rows === null) {
    return { ok: false, error: 'service_unavailable', status: 503 };
  }

  if (isAllowlisted(user.phone, rows)) {
    return { ok: true, userId: user.id, phone: user.phone ?? '' };
  }

  return { ok: false, error: 'forbidden', status: 403 };
}
