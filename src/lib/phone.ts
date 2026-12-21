/**
 * Phone number helpers.
 *
 * Admin/customer identity numbers are E.164 strings (e.g. "+917503776772").
 * They are used as *identifiers* — never as passwords or reusable credentials.
 * Authentication always goes through the Supabase phone-OTP flow.
 */

const E164_RE = /^\+[1-9]\d{9,14}$/;

/**
 * Normalise a phone input to E.164.
 * - "+91 75037 76772" / "0091..." / "917503776772" / "7503776772" are accepted.
 * - Bare 10-digit numbers are assumed to be Indian (+91), matching the salon's
 *   market; document this assumption for operators.
 * Returns null when the input cannot be interpreted.
 */
export function normalizePhoneE164(input: string): string | null {
  if (!input) return null;
  const trimmed = input.trim();

  if (trimmed.startsWith('+')) {
    const digits = trimmed.replace(/\D/g, '');
    const candidate = `+${digits}`;
    return E164_RE.test(candidate) ? candidate : null;
  }

  let digits = trimmed.replace(/\D/g, '');

  if (digits.startsWith('00')) {
    digits = digits.slice(2);
    const candidate = `+${digits}`;
    return E164_RE.test(candidate) ? candidate : null;
  }

  if (digits.length === 12 && digits.startsWith('91')) {
    const candidate = `+${digits}`;
    return E164_RE.test(candidate) ? candidate : null;
  }

  if (digits.length === 11 && digits.startsWith('0')) {
    // Leading trunk zero: 0 76785 08603 → +91 76785 08603
    const candidate = `+91${digits.slice(1)}`;
    return E164_RE.test(candidate) ? candidate : null;
  }

  if (digits.length === 10) {
    const candidate = `+91${digits}`;
    return E164_RE.test(candidate) ? candidate : null;
  }

  return null;
}

/** Digits only, no plus — the format used for wa.me links. */
export function toDigits(phone: string): string {
  return phone.replace(/\D/g, '');
}

/**
 * Allowlist matching used (server-side) to decide admin access.
 * Compares digit-only forms; also matches on the last 10 digits so that
 * "+91XXXXXXXXXX", "91XXXXXXXXXX" and "XXXXXXXXXX" all identify the same
 * Indian number. Two *different* numbers can never share the last 10 digits.
 */
export function phoneMatchesAllowlist(
  phone: string | null | undefined,
  allowlist: string[],
): boolean {
  if (!phone) return false;
  const subject = toDigits(phone);
  if (subject.length < 10) return false;
  const subjectTail = subject.slice(-10);

  return allowlist.some((allowed) => {
    const candidate = toDigits(allowed);
    if (!candidate) return false;
    return candidate === subject || candidate.slice(-10) === subjectTail;
  });
}

/** Display formatting for the public contact number: "076785 08603" → tel: link. */
export function phoneToTelHref(display: string): string {
  const digits = display.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 11 && digits.startsWith('0')) return `tel:+91${digits.slice(1)}`;
  if (digits.length === 10) return `tel:+91${digits}`;
  if (display.startsWith('+')) return `tel:+${digits}`;
  return `tel:${digits}`;
}
