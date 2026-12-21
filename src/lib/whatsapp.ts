/**
 * "Book Now → WhatsApp" flow helpers.
 *
 * WhatsApp does not allow a website to silently send messages. We open the
 * wa.me deep link with the message *prefilled* and clearly ask the customer to
 * tap Send. The destination number is an admin-editable setting and is never
 * hardcoded here.
 */

export interface WhatsAppBookingFields {
  serviceName: string;
  priceDisplay: string;
  customerName: string;
  customerPhone: string;
  preferredAt?: string | null;
  note?: string | null;
}

/** Exact message template required by the booking flow. */
export function buildWhatsAppMessage(fields: WhatsAppBookingFields): string {
  const lines: string[] = [
    'Hello Roli Makeover & Beauty Salon, I would like to enquire/book:',
    `Service: ${fields.serviceName}`,
    `Displayed price: ${fields.priceDisplay}`,
    `Customer name: ${fields.customerName}`,
    `Customer phone: ${fields.customerPhone}`,
  ];

  const preferred = fields.preferredAt?.trim();
  if (preferred) lines.push(`Preferred date/time: ${preferred}`);

  const note = fields.note?.trim();
  if (note) lines.push(`Note: ${note}`);

  lines.push('Please confirm availability.');
  return lines.join('\n');
}

/**
 * Normalise an admin-entered WhatsApp destination to plain digits in
 * international format (no "+", suitable for wa.me/<number>).
 * Returns null when the value cannot be interpreted as a valid number.
 */
export function normalizeWhatsAppNumber(input: string): string | null {
  if (!input) return null;
  let digits = input.replace(/\D/g, '');

  if (digits.startsWith('00')) digits = digits.slice(2);

  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return digits;
  if (digits.length >= 10 && digits.length <= 15 && !digits.startsWith('0')) return digits;

  return null;
}

/** Build a correctly encoded wa.me URL, or null when the number is missing/invalid. */
export function buildWhatsAppUrl(
  numberDigits: string | null | undefined,
  message: string,
): string | null {
  if (!numberDigits) return null;
  const digits = numberDigits.replace(/\D/g, '');
  if (!/^\d{10,15}$/.test(digits)) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}
