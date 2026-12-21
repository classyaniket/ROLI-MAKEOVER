import { beforeEach, describe, expect, it } from 'vitest';
import { rateLimit, resetRateLimits } from '@/lib/rate-limit';

describe('rateLimit', () => {
  beforeEach(() => resetRateLimits());

  it('allows up to the limit within the window', () => {
    const now = 1_000_000;
    for (let i = 0; i < 5; i++) {
      expect(rateLimit('ip-a', { limit: 5, windowMs: 60_000 }, now).ok).toBe(true);
    }
    const blocked = rateLimit('ip-a', { limit: 5, windowMs: 60_000 }, now);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfter).toBeGreaterThan(0);
  });

  it('isolates keys (different IPs are independent)', () => {
    const now = 2_000_000;
    for (let i = 0; i < 5; i++) rateLimit('ip-b', { limit: 5, windowMs: 60_000 }, now);
    expect(rateLimit('ip-b', { limit: 5, windowMs: 60_000 }, now).ok).toBe(false);
    expect(rateLimit('ip-c', { limit: 5, windowMs: 60_000 }, now).ok).toBe(true);
  });

  it('slides the window over time', () => {
    const start = 3_000_000;
    for (let i = 0; i < 5; i++) rateLimit('ip-d', { limit: 5, windowMs: 60_000 }, start);
    expect(rateLimit('ip-d', { limit: 5, windowMs: 60_000 }, start).ok).toBe(false);
    // 61 seconds later the old hits expire
    expect(rateLimit('ip-d', { limit: 5, windowMs: 60_000 }, start + 61_000).ok).toBe(true);
  });
});
