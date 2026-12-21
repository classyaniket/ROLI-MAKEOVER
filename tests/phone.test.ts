import { describe, expect, it } from 'vitest';
import { normalizePhoneE164, phoneMatchesAllowlist, phoneToTelHref } from '@/lib/phone';

describe('normalizePhoneE164', () => {
  it('accepts the two admin numbers in display format', () => {
    expect(normalizePhoneE164('+91 75037 76772')).toBe('+917503776772');
    expect(normalizePhoneE164('7503776772')).toBe('+917503776772');
    expect(normalizePhoneE164('07503776772')).toBe('+917503776772');
    expect(normalizePhoneE164('918447231289')).toBe('+918447231289');
  });

  it('rejects invalid numbers', () => {
    expect(normalizePhoneE164('')).toBeNull();
    expect(normalizePhoneE164('12345')).toBeNull();
    expect(normalizePhoneE164('+91')).toBeNull();
  });
});

describe('phoneMatchesAllowlist (server-side admin gate)', () => {
  const allowlist = ['+917503776772', '+918447231289'];

  it('allows exactly the two seeded admin numbers', () => {
    expect(phoneMatchesAllowlist('+917503776772', allowlist)).toBe(true);
    expect(phoneMatchesAllowlist('+918447231289', allowlist)).toBe(true);
    expect(phoneMatchesAllowlist('917503776772', allowlist)).toBe(true);
    expect(phoneMatchesAllowlist('75037 76772', allowlist)).toBe(true);
  });

  it('denies a third, unapproved identity server-side', () => {
    expect(phoneMatchesAllowlist('+919999999999', allowlist)).toBe(false);
    expect(phoneMatchesAllowlist('9876543210', allowlist)).toBe(false);
    expect(phoneMatchesAllowlist(null, allowlist)).toBe(false);
    expect(phoneMatchesAllowlist(undefined, allowlist)).toBe(false);
    expect(phoneMatchesAllowlist('', allowlist)).toBe(false);
  });

  it('ignores inactive allowlist rows', () => {
    expect(phoneMatchesAllowlist('+917503776772', [])).toBe(false);
  });
});

describe('phoneToTelHref', () => {
  it('converts the public display number to an Indian tel: link', () => {
    expect(phoneToTelHref('076785 08603')).toBe('tel:+917678508603');
  });

  it('handles E.164 input', () => {
    expect(phoneToTelHref('+917678508603')).toBe('tel:+917678508603');
  });
});
