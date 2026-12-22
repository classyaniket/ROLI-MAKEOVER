'use client';

import { sanitizeDetails, type ErrorCategory } from '@/lib/error-log';

/**
 * Fire-and-forget client error reporting → POST /api/client-error
 * (server-validated, rate-limited, stored in admin-only error_logs).
 * NEVER throws: reporting failures must not affect the visitor experience.
 */
export function reportClientError(entry: {
  category: Extract<ErrorCategory, 'frontend' | 'auth' | 'api'>;
  message: string;
  details?: Record<string, unknown>;
}): void {
  try {
    const body = JSON.stringify({
      category: entry.category,
      message: entry.message.slice(0, 1000),
      path: window.location.pathname,
      details: sanitizeDetails(entry.details ?? {}),
    });
    void fetch('/api/client-error', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => undefined);
  } catch {
    // Reporting must never crash the page.
  }
}
