/**
 * Email identity helpers (pure, safe on client and server).
 *
 * Canonical form is trimmed + lower-cased. Admin authorisation NEVER relies
 * on these helpers alone on the client — requireAdmin() re-checks the
 * verified session email against the database allowlist server-side.
 */
export function normalizeEmail(email: string | null | undefined): string {
  return (email ?? '').trim().toLowerCase();
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Basic format check mirrored by the Zod schemas in validation.ts. */
export function isValidEmail(email: string | null | undefined): boolean {
  const normalized = normalizeEmail(email);
  return normalized.length <= 254 && EMAIL_RE.test(normalized);
}
