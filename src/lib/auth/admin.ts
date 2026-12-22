import { getServerClient } from '@/lib/supabase/server';
import { getServiceClient } from '@/lib/supabase/admin';
import { normalizeEmail } from '@/lib/auth/email';
import { getSupabaseConfig } from '@/lib/env';
import { logAuthError } from '@/lib/errors';

export type AdminGuardError =
  'not_configured' | 'unauthenticated' | 'forbidden' | 'service_unavailable';

export type AdminGuardResult =
  | { ok: true; userId: string; email: string }
  | { ok: false; error: AdminGuardError; status: 401 | 403 | 503 };

export interface AllowlistRow {
  email: string;
  is_active: boolean;
  role?: string | null;
}

/**
 * Pure allowlist evaluation — the single source of truth for "may this
 * VERIFIED email act as an admin?". Used by requireAdmin() and unit tests.
 * Unverified emails never match: callers must pass email_confirmed_at users.
 */
export function isAllowlisted(email: string | null | undefined, rows: AllowlistRow[]): boolean {
  const subject = normalizeEmail(email);
  if (!subject) return false;
  return rows.some(
    (row) =>
      row.is_active && (!row.role || row.role === 'admin') && normalizeEmail(row.email) === subject,
  );
}

/**
 * Load the admin allowlist (server-side only, service role).
 * Returns null when the service key or database is unavailable.
 */
export async function loadAllowlist(): Promise<AllowlistRow[] | null> {
  const svc = getServiceClient();
  if (!svc) return null;

  const { data, error } = await svc.from('admin_allowlist').select('email, is_active, role');

  if (error || !data) return null;
  return data as AllowlistRow[];
}

/**
 * THE server-side admin gate. Every admin route, API endpoint and dashboard
 * page must call this. Client-side checks are convenience only.
 *
 * Authorisation requires ALL of:
 *  1. Supabase configured (else 503 + setup guidance — never fails open).
 *  2. A valid Supabase Auth session (email/password or Google OAuth).
 *  3. A CONFIRMED email on that account (email_confirmed_at set — Google
 *     accounts are confirmed by Google; password accounts must verify).
 *  4. That exact email present + active in the `admin_allowlist` table,
 *     proven inside Postgres by the security-definer is_admin() RPC, with
 *     a direct service-role allowlist read as defence-in-depth fallback.
 *
 * Exactly two emails are seeded. No self-service path exists: registering
 * with any other email creates a normal customer, never an admin.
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

  const verifiedEmail = user.email_confirmed_at ? normalizeEmail(user.email) : '';
  if (!verifiedEmail) {
    // Signed in but email unverified → never an admin.
    return { ok: false, error: 'forbidden', status: 403 };
  }

  // Primary check: runs inside Postgres against admin_allowlist (RLS-safe,
  // security definer — sees the allowlist without exposing it to clients).
  try {
    const { data: isAdmin, error } = await supabase.rpc('is_admin');
    if (!error && typeof isAdmin === 'boolean') {
      return isAdmin
        ? { ok: true, userId: user.id, email: verifiedEmail }
        : { ok: false, error: 'forbidden', status: 403 };
    }
  } catch {
    // Fall through to the service-role check below.
  }

  // Fallback / defence-in-depth: direct server-side allowlist read.
  const rows = await loadAllowlist();
  if (rows === null) {
    await logAuthError('admin allowlist unavailable', new Error('allowlist read failed'));
    return { ok: false, error: 'service_unavailable', status: 503 };
  }

  if (isAllowlisted(verifiedEmail, rows)) {
    return { ok: true, userId: user.id, email: verifiedEmail };
  }

  return { ok: false, error: 'forbidden', status: 403 };
}
