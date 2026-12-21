import { describe, expect, it } from 'vitest';
import { formatClock12h, formatHours, formatPrice, slugify } from '@/lib/format';

describe('formatPrice', () => {
  it('formats INR with Indian grouping', () => {
    expect(formatPrice(5000)).toBe('₹5,000');
    expect(formatPrice(100000)).toBe('₹1,00,000');
  });
});

describe('formatClock12h', () => {
  it('formats 24h times to 12h display', () => {
    expect(formatClock12h('22:00')).toBe('10 PM');
    expect(formatClock12h('09:30')).toBe('9:30 AM');
    expect(formatClock12h('12:00')).toBe('12 PM');
  });

  it('returns empty for invalid input', () => {
    expect(formatClock12h('')).toBe('');
    expect(formatClock12h('25:00')).toBe('');
  });
});

describe('formatHours (verified values only)', () => {
  it('never invents an opening time — closing only shows “Closes …”', () => {
    expect(formatHours('', '22:00').text).toBe('Closes 10 PM');
  });

  it('shows nothing when no hours are configured', () => {
    expect(formatHours('', '').text).toBeNull();
  });

  it('computes open/closed only when BOTH times are known', () => {
    // 15:00 local on a day with 10:00–22:00 hours → open
    const midday = new Date('2026-12-21T15:00:00');
    expect(formatHours('10:00', '22:00', midday).text).toBe('Open · Closes 10 PM');
    const night = new Date('2026-12-21T23:00:00');
    expect(formatHours('10:00', '22:00', night).text).toBe('Closed · Opens 10 AM');
  });
});

describe('slugify', () => {
  it('produces url-safe slugs', () => {
    expect(slugify('Bridal Makeup!')).toBe('bridal-makeup');
    expect(slugify('  Face & Cleanup  ')).toBe('face-cleanup');
  });
});
