import { getServiceClient } from '@/lib/supabase/admin';
import {
  errorMessage,
  sanitizeErrorEntry,
  type ErrorCategory,
  type ErrorLogEntryInput,
} from '@/lib/error-log';

/**
 * Server-side error logger → Supabase `error_logs` table (admin-only RLS).
 *
 * Contract: NEVER throws and never blocks the caller on failure. If logging
 * itself fails, a sanitized one-liner goes to the server console instead —
 * a logging outage must never crash the website or leak details to visitors.
 * Import ONLY from server code (route handlers, server components,
 * instrumentation). Client code reports via POST /api/client-error.
 */
export async function logError(entry: ErrorLogEntryInput): Promise<void> {
  try {
    const row = sanitizeErrorEntry(entry);
    const svc = getServiceClient();
    if (!svc) {
      console.warn(`[error-log] ${row.category}: ${row.message}`);
      return;
    }
    const { error } = await svc.from('error_logs').insert(row);
    if (error) {
      console.warn(`[error-log] insert failed (${row.category}): ${row.message}`);
    }
  } catch {
    // Logging must never crash the app — swallow silently.
  }
}

/** Log a Supabase/database failure with a short context label. */
export async function logDbError(
  context: string,
  error: unknown,
  extra?: Partial<ErrorLogEntryInput>,
): Promise<void> {
  await logError({
    category: 'database',
    message: errorMessage(error),
    ...extra,
    details: { context, ...(extra?.details ?? {}) },
  });
}

/** Log an authentication failure (friendly message shown to the visitor). */
export async function logAuthError(
  context: string,
  error: unknown,
  extra?: Partial<ErrorLogEntryInput>,
): Promise<void> {
  await logError({
    category: 'auth',
    message: errorMessage(error),
    ...extra,
    details: { context, ...(extra?.details ?? {}) },
  });
}

export type { ErrorCategory, ErrorLogEntryInput };
