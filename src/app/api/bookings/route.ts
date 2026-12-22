import { NextRequest, NextResponse } from 'next/server';
import { bookingFormSchema, firstZodError } from '@/lib/validation';
import { getServiceClient } from '@/lib/supabase/admin';
import { getSiteSettings } from '@/lib/data';
import { buildServiceSnapshot, GENERAL_ENQUIRY } from '@/lib/booking';
import { buildWhatsAppMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from '@/lib/whatsapp';
import { normalizePhoneE164 } from '@/lib/phone';
import { rateLimit } from '@/lib/rate-limit';
import { jsonError, jsonOk } from '@/lib/api';
import { logDbError } from '@/lib/errors';
import { getClientIp } from '@/lib/utils';

export const dynamic = 'force-dynamic';

const RATE = { limit: 10, windowMs: 60 * 60 * 1000 }; // 10 requests / hour / IP

/**
 * Public booking / enquiry submission (works as a guest).
 *
 * - Validates server-side, rate-limits, drops honeypot spam.
 * - Snapshots the service name + currently displayed price from the database
 *   (client-supplied prices are never trusted).
 * - Saves the request as status 'new' — a REQUEST, never a confirmation.
 * - Returns a wa.me URL with the message prefilled; the client opens it and
 *   the customer taps Send. Nothing is ever sent automatically.
 */
export async function POST(request: NextRequest): Promise<NextResponse> {
  const ip = getClientIp(request.headers);
  const limited = rateLimit(`booking:${ip}`, RATE);
  if (!limited.ok) {
    return jsonError('Too many requests. Please try again later.', 429, {
      retryAfter: limited.retryAfter,
    });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return jsonError('Invalid request body.', 400);
  }

  const parsed = bookingFormSchema.safeParse(body);
  if (!parsed.success) {
    return jsonError(firstZodError(parsed.error), 422);
  }

  const input = parsed.data;

  // Honeypot filled → silent drop (pretend success so bots learn nothing).
  if (input.website) {
    return jsonOk({ id: null, whatsapp: { configured: false, url: null } });
  }

  const customerPhone = normalizePhoneE164(input.customerPhone);
  if (!customerPhone) {
    return jsonError('Please enter a valid phone number.', 422);
  }

  const svc = getServiceClient();
  if (!svc) {
    return jsonError(
      'The booking system is not configured yet. Please call the salon directly.',
      503,
    );
  }

  // Server-side snapshot of service name + current displayed price.
  let snapshot = GENERAL_ENQUIRY;
  if (input.serviceId) {
    const { data: service, error } = await svc
      .from('services')
      .select('id, name, price, is_active')
      .eq('id', input.serviceId)
      .maybeSingle();

    if (error || !service || !service.is_active) {
      return jsonError('That service is no longer available. Please choose another.', 422);
    }
    snapshot = buildServiceSnapshot(service);
  }

  // Optional: attach to a signed-in customer's own account.
  let userId: string | null = null;
  try {
    const { getServerClient } = await import('@/lib/supabase/server');
    const serverClient = await getServerClient();
    if (serverClient) {
      const {
        data: { user },
      } = await serverClient.auth.getUser();
      userId = user?.id ?? null;
    }
  } catch {
    // Guest request — perfectly fine.
  }

  const { data: row, error: insertError } = await svc
    .from('booking_requests')
    .insert({
      user_id: userId,
      customer_name: input.customerName.trim(),
      customer_phone: customerPhone,
      service_id: input.serviceId || null,
      service_name_snapshot: snapshot.serviceName,
      price_snapshot: snapshot.price,
      price_display_snapshot: snapshot.priceDisplay,
      preferred_at: input.preferredAt?.trim() || null,
      message: input.message?.trim() || null,
      status: 'new',
      source: 'website',
    })
    .select('id')
    .single();

  if (insertError || !row) {
    await logDbError('booking insert failed', insertError, {
      path: '/api/bookings',
      method: 'POST',
    });
    return jsonError('We could not save your request right now. Please try again.', 500);
  }

  // Build the WhatsApp continuation (destination is an editable admin setting).
  const { settings } = await getSiteSettings();
  const waNumber = normalizeWhatsAppNumber(settings.whatsapp_booking_number);
  const message = buildWhatsAppMessage({
    serviceName: snapshot.serviceName,
    priceDisplay: snapshot.priceDisplay,
    customerName: input.customerName.trim(),
    customerPhone,
    preferredAt: input.preferredAt?.trim() || null,
    note: input.message?.trim() || null,
  });

  return jsonOk({
    id: row.id,
    whatsapp: {
      configured: Boolean(waNumber),
      url: waNumber ? buildWhatsAppUrl(waNumber, message) : null,
    },
  });
}
