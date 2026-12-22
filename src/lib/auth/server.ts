import type { NextRequest, NextResponse } from 'next/server';
import type { ZodType, ZodTypeDef } from 'zod';
import { jsonError } from '@/lib/api';
import { describeAuthError, type AuthContext } from '@/lib/auth/messages';
import { errorMessage } from '@/lib/error-log';
import { logAuthError } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/utils';
import { firstZodError } from '@/lib/validation';

/** Public host of this request (Vercel/preview proxies set x-forwarded-host). */
function requestHost(request: NextRequest): string {
  return request.headers.get('x-forwarded-host') ?? request.headers.get('host') ?? '';
}

/**
 * Absolute URL on the origin the visitor is using, for emailed links.
 * Supabase only honours origins on its redirect allow-list, so a forged Host
 * header cannot send a link elsewhere.
 */
export function absoluteUrl(request: NextRequest, path: string): string {
  const proto =
    request.headers.get('x-forwarded-proto')?.split(',')[0] ??
    new URL(request.url).protocol.replace(':', '');
  return new URL(path, `${proto}://${requestHost(request)}`).toString();
}

/**
 * Shared front door of every auth endpoint: same-origin check, rate limit and
 * validation. Returns the parsed body, or a ready-to-send error response.
 */
export async function readAuthRequest<T>(
  request: NextRequest,
  action: string,
  schema: ZodType<T, ZodTypeDef, unknown>,
  limit: { limit: number; windowMs: number },
): Promise<{ ok: true; data: T } | { ok: false; response: NextResponse }> {
  const origin = request.headers.get('origin');
  if (origin) {
    let host = '';
    try {
      host = new URL(origin).host;
    } catch {
      // "null" or malformed origin: rejected below.
    }
    if (host !== requestHost(request)) {
      return { ok: false, response: jsonError('This request is not allowed.', 403) };
    }
  }

  const limited = rateLimit(`auth:${action}:${getClientIp(request.headers)}`, limit);
  if (!limited.ok) {
    return {
      ok: false,
      response: jsonError('Too many attempts. Please wait a few minutes and try again.', 429, {
        retryAfter: limited.retryAfter,
      }),
    };
  }

  const body: unknown = await request.json().catch(() => null);
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    return {
      ok: false,
      response: jsonError(body ? firstZodError(parsed.error) : 'Invalid request.', 422),
    };
  }
  return { ok: true, data: parsed.data };
}

/**
 * Records an auth failure in the admin-only error log (never the email,
 * password or tokens) and answers the visitor with one friendly message.
 */
export async function authFailure(
  request: NextRequest,
  context: AuthContext,
  error: unknown,
): Promise<NextResponse> {
  const { code, status } = (error ?? {}) as { code?: string; status?: number };
  const upstream = typeof status === 'number' && status >= 400 && status <= 599 ? status : 500;
  await logAuthError(context, error, {
    level: upstream < 500 && upstream !== 429 ? 'warning' : 'error',
    path: request.nextUrl.pathname,
    method: request.method,
    statusCode: upstream,
    userAgent: request.headers.get('user-agent'),
    details: { reason: code ?? 'unknown' },
  });
  return jsonError(describeAuthError(errorMessage(error), context, code), upstream, {
    code: code ?? 'unknown',
  });
}

/** Supabase env vars missing: log it and fail closed. */
export function authUnavailable(request: NextRequest, context: AuthContext): Promise<NextResponse> {
  return authFailure(request, context, {
    message: 'Supabase is not configured',
    code: 'not_configured',
    status: 503,
  });
}
