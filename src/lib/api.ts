import { NextResponse } from 'next/server';
import { GENERIC_ERROR_MESSAGE } from '@/lib/error-log';
import { logDbError } from '@/lib/errors';
import type { AdminGuardError } from '@/lib/auth/admin';

export { GENERIC_ERROR_MESSAGE };

/** Consistent JSON envelopes for API route handlers. */
export function jsonOk(data: Record<string, unknown> = {}, init?: ResponseInit): NextResponse {
  return NextResponse.json({ ok: true, ...data }, init);
}

export function jsonError(
  message: string,
  status: number,
  extra?: Record<string, unknown>,
): NextResponse {
  return NextResponse.json({ ok: false, error: message, ...extra }, { status });
}

/** Friendly visitor/admin-safe message for an admin-guard outcome. */
export function guardErrorMessage(error: AdminGuardError): string {
  switch (error) {
    case 'unauthenticated':
      return 'Your session has expired. Please sign in again.';
    case 'forbidden':
      return 'You do not have permission to do that.';
    default:
      return GENERIC_ERROR_MESSAGE;
  }
}

/**
 * Database failure response: logs the technical detail server-side
 * (admin-only error_logs) and returns ONLY a clean message to the client.
 * Raw database/SQL error text is never exposed.
 */
export async function dbErrorResponse(
  context: string,
  error: unknown,
  status = 500,
  message: string = GENERIC_ERROR_MESSAGE,
): Promise<NextResponse> {
  await logDbError(context, error);
  return jsonError(message, status);
}
