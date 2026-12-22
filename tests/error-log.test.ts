import { describe, expect, it, vi } from 'vitest';
import { sanitizeDetails, sanitizeErrorEntry, GENERIC_ERROR_MESSAGE } from '@/lib/error-log';
import { logError } from '@/lib/errors';

vi.mock('@/lib/supabase/admin', () => ({
  getServiceClient: () => null,
}));

describe('sanitizeDetails', () => {
  it('redacts secret-looking keys at any depth', () => {
    const out = sanitizeDetails({
      password: 'hunter2',
      nested: { access_token: 'abc', keep: 'yes' },
      Authorization: 'Bearer xyz',
      note: 'fine',
    }) as Record<string, unknown>;
    expect(out.password).toBe('[redacted]');
    expect((out.nested as Record<string, unknown>).access_token).toBe('[redacted]');
    expect((out.nested as Record<string, unknown>).keep).toBe('yes');
    expect(out.Authorization).toBe('[redacted]');
    expect(out.note).toBe('fine');
  });

  it('truncates long strings and caps arrays', () => {
    const out = sanitizeDetails({
      blob: 'x'.repeat(1000),
      list: Array.from({ length: 30 }, (_, i) => i),
    }) as {
      blob: string;
      list: number[];
    };
    expect(out.blob.length).toBeLessThanOrEqual(300);
    expect(out.list.length).toBe(10);
  });
});

describe('sanitizeErrorEntry', () => {
  it('strips query strings from paths (tokens never stored)', () => {
    const row = sanitizeErrorEntry({
      category: 'auth',
      message: 'boom',
      path: '/auth/callback?code=secret-code&next=/admin',
    });
    expect(row.path).toBe('/auth/callback');
    expect(row.path).not.toContain('secret-code');
  });

  it('defaults unknown categories to server and caps message length', () => {
    const row = sanitizeErrorEntry({
      category: 'nonsense' as never,
      message: 'x'.repeat(5000),
    });
    expect(row.category).toBe('server');
    expect(row.message.length).toBeLessThanOrEqual(1000);
  });
});

describe('logError', () => {
  it('never throws when the service client is unavailable', async () => {
    await expect(
      logError({ category: 'server', message: 'test', details: { password: 'x' } }),
    ).resolves.toBeUndefined();
  });
});

describe('GENERIC_ERROR_MESSAGE', () => {
  it('is the single clean visitor-facing message', () => {
    expect(GENERIC_ERROR_MESSAGE).toBe('Something went wrong. Please try again.');
  });
});
