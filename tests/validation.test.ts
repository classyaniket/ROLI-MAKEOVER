import { describe, expect, it } from 'vitest';
import { bookingFormSchema, reviewFormSchema } from '@/lib/validation';

describe('bookingFormSchema', () => {
  const valid = {
    customerName: 'Asha Verma',
    customerPhone: '+919876543210',
    serviceId: undefined,
    preferredAt: 'Saturday 4 PM',
    message: 'Please call first',
    consent: true,
  };

  it('accepts a valid guest booking', () => {
    expect(bookingFormSchema.safeParse(valid).success).toBe(true);
  });

  it('requires explicit consent', () => {
    const result = bookingFormSchema.safeParse({ ...valid, consent: false });
    expect(result.success).toBe(false);
  });

  it('requires a name', () => {
    const result = bookingFormSchema.safeParse({ ...valid, customerName: '  ' });
    expect(result.success).toBe(false);
  });

  it('rejects honeypot input (bot submissions)', () => {
    const result = bookingFormSchema.safeParse({ ...valid, website: 'http://spam' });
    expect(result.success).toBe(false);
  });

  it('accepts optional fields being absent', () => {
    const result = bookingFormSchema.safeParse({
      customerName: 'Guest',
      customerPhone: '9876543210',
      consent: true,
    });
    expect(result.success).toBe(true);
  });
});

describe('reviewFormSchema', () => {
  const valid = {
    displayName: 'Happy Customer',
    rating: 4,
    feedback: 'Lovely experience at the salon.',
    serviceName: 'Facial',
    consent: true,
  };

  it('accepts a valid review', () => {
    expect(reviewFormSchema.safeParse(valid).success).toBe(true);
  });

  it('requires consent', () => {
    expect(reviewFormSchema.safeParse({ ...valid, consent: false }).success).toBe(false);
  });

  it('clamps rating to 1–5', () => {
    expect(reviewFormSchema.safeParse({ ...valid, rating: 0 }).success).toBe(false);
    expect(reviewFormSchema.safeParse({ ...valid, rating: 6 }).success).toBe(false);
    expect(reviewFormSchema.safeParse({ ...valid, rating: 5 }).success).toBe(true);
  });

  it('requires written feedback', () => {
    expect(reviewFormSchema.safeParse({ ...valid, feedback: '' }).success).toBe(false);
  });

  it('rejects the honeypot field', () => {
    expect(reviewFormSchema.safeParse({ ...valid, website: 'x' }).success).toBe(false);
  });
});
