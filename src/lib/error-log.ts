import { z } from 'zod';

/**
 * Shared, pure error-logging primitives — safe to import from client and
 * server code (no secrets, no service-role client here).
 *
 * Visitor-facing rule: pages only ever show GENERIC_ERROR_MESSAGE (or a
 * friendly, hand-written equivalent). Diagnostics are sanitized here and
 * stored server-side in the admin-only `error_logs` table.
 */
export const GENERIC_ERROR_MESSAGE = 'Something went wrong. Please try again.';

export const ERROR_CATEGORIES = ['frontend', 'api', 'auth', 'database', 'admin', 'server'] as const;
export type ErrorCategory = (typeof ERROR_CATEGORIES)[number];

export interface ErrorLogEntryInput {
  category: ErrorCategory;
  level?: 'error' | 'warning';
  message: string;
  /** Request path only — query strings are stripped before storage. */
  path?: string | null;
  method?: string | null;
  statusCode?: number | null;
  userId?: string | null;
  userAgent?: string | null;
  details?: Record<string, unknown> | null;
}

export interface SanitizedErrorEntry {
  category: ErrorCategory;
  level: 'error' | 'warning';
  message: string;
  path: string | null;
  method: string | null;
  status_code: number | null;
  user_id: string | null;
  user_agent: string | null;
  details: Record<string, unknown>;
}

const SENSITIVE_KEY_RE =
  /password|passwd|pwd|token|secret|authorization|auth[_-]?token|cookie|api[_-]?key|service[_-]?role|credential|otp|code/i;

/** Free text can carry a token or an address too, whatever key it sits under. */
function scrub(value: string): string {
  return value
    .replace(/eyJ[\w-]+\.[\w-]+\.[\w-]*/g, '[token]')
    .replace(
      /\b(access_token|refresh_token|token|token_hash|code|password)=[^\s&"']+/gi,
      '$1=[redacted]',
    )
    .replace(/[^\s@"'<>()=,;:]+@[^\s@"'<>(),;:]+\.[a-z]{2,}/gi, '[email]');
}

function truncate(value: string, max: number): string {
  const clean = scrub(value);
  return clean.length > max ? `${clean.slice(0, max - 1)}…` : clean;
}

/**
 * Recursively sanitizes diagnostic details: drops secret-looking keys,
 * truncates long strings, caps array/object sizes. Never throws.
 */
export function sanitizeDetails(value: unknown, depth = 0): unknown {
  if (depth > 3) return '[truncated]';
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return truncate(value, 300);
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value === 'boolean') return value;
  if (Array.isArray(value)) return value.slice(0, 10).map((v) => sanitizeDetails(v, depth + 1));
  if (typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value as Record<string, unknown>).slice(0, 25)) {
      out[key] = SENSITIVE_KEY_RE.test(key) ? '[redacted]' : sanitizeDetails(val, depth + 1);
    }
    return out;
  }
  return truncate(String(value), 300);
}

/** Normalizes a log entry into the exact shape stored in `error_logs`. */
export function sanitizeErrorEntry(entry: ErrorLogEntryInput): SanitizedErrorEntry {
  const category = (ERROR_CATEGORIES as readonly string[]).includes(entry.category)
    ? entry.category
    : 'server';
  const rawPath = entry.path ? entry.path.split('?')[0] : null;
  const details = sanitizeDetails(entry.details ?? {});
  return {
    category: category as ErrorCategory,
    level: entry.level === 'warning' ? 'warning' : 'error',
    message: truncate(entry.message || GENERIC_ERROR_MESSAGE, 1000),
    path: rawPath ? truncate(rawPath, 300) : null,
    method: entry.method ? truncate(entry.method.toUpperCase(), 10) : null,
    status_code:
      entry.statusCode != null && entry.statusCode >= 100 && entry.statusCode <= 599
        ? Math.trunc(entry.statusCode)
        : null,
    user_id: entry.userId ?? null,
    user_agent: entry.userAgent ? truncate(entry.userAgent, 300) : null,
    details: (typeof details === 'object' && details !== null && !Array.isArray(details)
      ? details
      : {}) as Record<string, unknown>,
  };
}

/** Extracts a safe message string from an unknown thrown value. */
export function errorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (
    err &&
    typeof err === 'object' &&
    'message' in err &&
    typeof (err as { message: unknown }).message === 'string'
  ) {
    return (err as { message: string }).message;
  }
  return String(err ?? GENERIC_ERROR_MESSAGE);
}

/** Validation schema for the public client-error reporting endpoint. */
export const clientErrorSchema = z.object({
  category: z.enum(['frontend', 'auth', 'api']),
  level: z.enum(['error', 'warning']).optional(),
  message: z.string().trim().min(1).max(1000),
  path: z.string().max(300).optional().or(z.literal('')),
  details: z.record(z.unknown()).optional(),
});
