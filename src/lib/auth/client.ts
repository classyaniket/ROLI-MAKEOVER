'use client';

import { GENERIC_ERROR_MESSAGE } from '@/lib/error-log';

export type AuthResult<T> =
  { ok: true; data: T } | { ok: false; error: string; code?: string; status: number };

/** Calls one of our own /api/auth endpoints. Never throws. */
export async function postAuth<T = Record<string, never>>(
  action: string,
  body: Record<string, unknown> = {},
): Promise<AuthResult<T>> {
  try {
    const res = await fetch(`/api/auth/${action}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const json = await res.json();
    if (res.ok && json.ok) return { ok: true, data: json as T };
    return {
      ok: false,
      error: typeof json.error === 'string' ? json.error : GENERIC_ERROR_MESSAGE,
      code: json.code,
      status: res.status,
    };
  } catch {
    return {
      ok: false,
      error: 'We could not reach the website. Please check your connection and try again.',
      status: 0,
    };
  }
}

export interface LinkResult {
  accessToken?: string;
  refreshToken?: string;
  type?: string;
  failed: boolean;
}

/**
 * Reads the result Supabase puts in the URL after an emailed link is opened,
 * then removes it so tokens do not stay in the address bar or history.
 */
export function takeLinkResult(): LinkResult {
  const hash = new URLSearchParams(window.location.hash.slice(1));
  const query = new URLSearchParams(window.location.search);
  window.history.replaceState(null, '', window.location.pathname);
  return {
    accessToken: hash.get('access_token') ?? undefined,
    refreshToken: hash.get('refresh_token') ?? undefined,
    type: hash.get('type') ?? undefined,
    failed: hash.has('error') || query.has('error'),
  };
}
