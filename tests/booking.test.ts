import { describe, expect, it } from 'vitest';
import { buildServiceSnapshot, GENERAL_ENQUIRY } from '@/lib/booking';

/**
 * Booking flow core: the service name and displayed price are snapshotted
 * server-side at submission time, so later price edits never rewrite history.
 */
describe('booking snapshots', () => {
  it('copies the exact service name and formats the displayed price', () => {
    const snapshot = buildServiceSnapshot({ name: 'Bridal Makeup', price: 5000 });
    expect(snapshot.serviceName).toBe('Bridal Makeup');
    expect(snapshot.price).toBe(5000);
    expect(snapshot.priceDisplay).toBe('₹5,000');
  });

  it('keeps decimals when present', () => {
    const snapshot = buildServiceSnapshot({ name: 'Test', price: 99.5 });
    expect(snapshot.priceDisplay).toBe('₹99.5');
  });

  it('shows “Contact for details” when no price is published', () => {
    const snapshot = buildServiceSnapshot({ name: 'Skin care', price: null });
    expect(snapshot.priceDisplay).toBe('Contact for details');
    expect(snapshot.price).toBe(0);
  });

  it('uses a stable general-enquiry snapshot when no service is chosen', () => {
    expect(GENERAL_ENQUIRY.serviceName).toBe('General enquiry');
    expect(GENERAL_ENQUIRY.priceDisplay).toBe('—');
  });

  it('is independent of future price changes (snapshot is a value copy)', () => {
    const service = { name: 'Clean-up', price: 800 };
    const snapshot = buildServiceSnapshot(service);
    service.price = 1200; // admin raises the price later
    expect(snapshot.price).toBe(800);
    expect(snapshot.priceDisplay).toBe('₹800');
  });
});
