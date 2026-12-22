import { NextRequest, NextResponse } from 'next/server';
import { clientErrorSchema } from '@/lib/error-log';
import { logError } from '@/lib/errors';
import { rateLimit } from '@/lib/rate-limit';
import { getClientIp } from '@/lib/utils';

export const dynamic = 'force-dynamic';

/**
 * Ingestion point for BROWSER error reports (frontend crashes, auth/OAuth
 * failures, failed fetch calls). Validated + rate-limited + sanitized here,
 * then stored server-side in the admin-only `error_logs` table. Always
 * answers quietly — logging outcomes are never leaked to the client, and
 * logging failures never crash anything.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const ip = getClientIp(request.headers);
    const limited = rateLimit(`client-error:${ip}`, { limit: 60, windowMs: 60 * 1000 });
    if (!limited.ok) return NextResponse.json({ ok: true });

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ ok: true });
    }

    const parsed = clientErrorSchema.safeParse(body);
    if (!parsed.success) return NextResponse.json({ ok: true });

    await logError({
      category: parsed.data.category,
      level: parsed.data.level ?? 'error',
      message: parsed.data.message,
      path: parsed.data.path || null,
      method: null,
      userAgent: request.headers.get('user-agent'),
      details: parsed.data.details ?? undefined,
    });
  } catch {
    // Swallow everything — error reporting must never break the site.
  }
  return NextResponse.json({ ok: true });
}
