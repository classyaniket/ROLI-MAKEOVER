import { NextResponse } from 'next/server';
import { getActiveServices } from '@/lib/data';
import { formatPrice } from '@/lib/format';
import { logError } from '@/lib/errors';
import { errorMessage } from '@/lib/error-log';

export const dynamic = 'force-dynamic';

/**
 * Public, read-only list of active services (used by the booking modal's
 * service picker). Never exposes inactive/hidden services.
 */
export async function GET(): Promise<NextResponse> {
  try {
    const services = await getActiveServices();
    return NextResponse.json({
      ok: true,
      services: services.map((s) => ({
        id: s.id,
        name: s.name,
        priceDisplay: s.price == null ? 'Contact for details' : formatPrice(s.price),
        durationMinutes: s.duration_minutes,
      })),
    });
  } catch (err) {
    await logError({
      category: 'api',
      message: errorMessage(err),
      path: '/api/services',
      method: 'GET',
    });
    return NextResponse.json({ ok: true, services: [] });
  }
}
