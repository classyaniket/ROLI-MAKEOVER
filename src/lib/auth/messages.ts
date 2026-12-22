import { GENERIC_ERROR_MESSAGE } from '@/lib/error-log';

/**
 * Turns raw Supabase Auth errors into friendly, visitor-safe messages.
 * Raw provider/technical text is never shown to visitors; detailed
 * diagnostics go to the admin-only error log instead.
 */
export type AuthContext = 'login' | 'register' | 'forgot' | 'reset' | 'resend' | 'logout';

export const ACCOUNT_EXISTS_MESSAGE =
  'This email already has an account, so we did not create another one. Log in, or reset your password if you do not remember it.';

export function describeAuthError(
  raw: string | null | undefined,
  context: AuthContext,
  code?: string,
): string {
  const m = (raw ?? '').toLowerCase();
  const is = (...codes: string[]) => code !== undefined && codes.includes(code);

  if (is('invalid_credentials') || m.includes('invalid login credentials')) {
    return 'The email or password is not correct. If you do not remember your password, you can reset it.';
  }
  if (is('email_not_confirmed') || m.includes('not confirmed')) {
    return 'Please confirm your email first — open the link in the email we sent you.';
  }
  if (
    is('user_already_exists', 'email_exists') ||
    m.includes('already registered') ||
    m.includes('already exists') ||
    m.includes('already been registered')
  ) {
    return ACCOUNT_EXISTS_MESSAGE;
  }
  // Supabase's built-in mailer refuses addresses outside the project team, and
  // SMTP outages land here too. The visitor cannot fix either one.
  if (
    is('email_address_not_authorized') ||
    m.includes('not authorized') ||
    (m.includes('error sending') && m.includes('email'))
  ) {
    return 'We could not send the email right now. Please try again later or call the salon.';
  }
  if (
    is('over_email_send_rate_limit', 'over_request_rate_limit') ||
    m.includes('rate limit') ||
    m.includes('too many') ||
    m.includes('for security purposes')
  ) {
    return context === 'login'
      ? 'Too many attempts. Please wait a few minutes and try again.'
      : 'An email was requested recently. Please check your inbox and spam folder, or try again later.';
  }
  if (is('same_password') || m.includes('should be different from the old')) {
    return 'Please choose a password you have not used before.';
  }
  if (
    is('weak_password') ||
    (m.includes('password') &&
      ['at least', 'characters', 'weak', 'pwned', 'compromised'].some((w) => m.includes(w)))
  ) {
    return 'Please choose a stronger password — at least 8 characters.';
  }
  if (
    is('email_address_invalid') ||
    m.includes('invalid email') ||
    m.includes('email address is invalid') ||
    m.includes('unable to validate email') ||
    (m.includes('email address') && m.includes('is invalid'))
  ) {
    return 'Please enter a valid email address.';
  }
  if (is('signup_disabled') || (m.includes('signup') && m.includes('disabled'))) {
    return 'New accounts are not open right now. Please log in instead.';
  }
  if (is('not_configured')) {
    return 'Accounts are not available right now. Please try again later.';
  }
  if (m.includes('fetch failed') || is('unexpected_failure')) return GENERIC_ERROR_MESSAGE;
  if (context === 'reset') {
    return 'This reset link is invalid or has expired. Please request a new one.';
  }
  if (context === 'register') return 'We could not create your account. Please try again.';
  return GENERIC_ERROR_MESSAGE;
}

export { GENERIC_ERROR_MESSAGE };
