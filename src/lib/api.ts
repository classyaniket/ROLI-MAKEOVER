import { NextResponse } from 'next/server';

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
