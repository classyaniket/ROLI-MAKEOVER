import { describe, expect, it } from 'vitest';
import { buildWhatsAppMessage, buildWhatsAppUrl, normalizeWhatsAppNumber } from '@/lib/whatsapp';

describe('buildWhatsAppMessage', () => {
  it('produces the exact required template with all fields', () => {
    const message = buildWhatsAppMessage({
      serviceName: 'Bridal Makeup',
      priceDisplay: '₹5,000',
      customerName: 'Asha Verma',
      customerPhone: '+919876543210',
      preferredAt: 'Saturday 4 PM',
      note: 'Please call before arriving',
    });

    expect(message).toBe(
      [
        'Hello Roli Makeover & Beauty Salon, I would like to enquire/book:',
        'Service: Bridal Makeup',
        'Displayed price: ₹5,000',
        'Customer name: Asha Verma',
        'Customer phone: +919876543210',
        'Preferred date/time: Saturday 4 PM',
        'Note: Please call before arriving',
        'Please confirm availability.',
      ].join('\n'),
    );
  });

  it('omits optional lines when not supplied', () => {
    const message = buildWhatsAppMessage({
      serviceName: 'General enquiry',
      priceDisplay: '—',
      customerName: 'Guest',
      customerPhone: '+911234567890',
    });

    expect(message).not.toContain('Preferred date/time:');
    expect(message).not.toContain('Note:');
    expect(message.endsWith('Please confirm availability.')).toBe(true);
  });
});

describe('normalizeWhatsAppNumber', () => {
  it('normalises Indian local formats to 91XXXXXXXXXX', () => {
    expect(normalizeWhatsAppNumber('98765 43210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('09876543210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('+91 98765 43210')).toBe('919876543210');
    expect(normalizeWhatsAppNumber('919876543210')).toBe('919876543210');
  });

  it('keeps other valid international numbers', () => {
    expect(normalizeWhatsAppNumber('+441234567890')).toBe('441234567890');
  });

  it('rejects junk', () => {
    expect(normalizeWhatsAppNumber('')).toBeNull();
    expect(normalizeWhatsAppNumber('abc')).toBeNull();
    expect(normalizeWhatsAppNumber('123')).toBeNull();
  });
});

describe('buildWhatsAppUrl', () => {
  it('builds a correctly encoded wa.me URL', () => {
    const url = buildWhatsAppUrl('919876543210', 'Hello\nService: Test & more');
    expect(url).toBe(
      `https://wa.me/919876543210?text=${encodeURIComponent('Hello\nService: Test & more')}`,
    );
  });

  it('returns null for missing or invalid numbers', () => {
    expect(buildWhatsAppUrl(null, 'hi')).toBeNull();
    expect(buildWhatsAppUrl('', 'hi')).toBeNull();
    expect(buildWhatsAppUrl('123', 'hi')).toBeNull();
    expect(buildWhatsAppUrl('919876543210', 'hi')).not.toBeNull();
  });
});
