import { GENERIC_ERROR_MESSAGE } from '@/lib/error-log';

/**
 * Turns raw Supabase Auth errors into friendly, visitor-safe messages.
 * Raw provider/technical text is never shown to visitors; detailed
 * diagnostics go to the admin-only error log instead.
 */
export type AuthContext = 'login' | 'register' | 'reset' | 'oauth' | 'resend';

export function describeAuthError(raw: string | null | undefined, context: AuthContext): string {
  const m = (raw ?? '').toLowerCase();

  if (m.includes('invalid login credentials')) {
    return context === 'login'
      ? 'The email or password is not correct. Please check them and try again.'
      : 'Those sign-in details are not correct. Please try again.';
  }
  if (m.includes('email not confirmed') || m.includes('not confirmed')) {
    return 'Please confirm your email first — we sent a verification link to your inbox.';
  }
  if (
    m.includes('already registered') ||
    m.includes('already exists') ||
    m.includes('already been registered')
  ) {
    return 'An account with this email already exists. Try signing in instead.';
  }
  if (m.includes('rate limit') || m.includes('too many')) {
    return 'Too many attempts. Please wait a minute and try again.';
  }
  if (
    m.includes('password') &&
    (m.includes('at least') ||
      m.includes('characters') ||
      m.includes('weak') ||
      m.includes('pwned') ||
      m.includes('compromised'))
  ) {
    return 'Please choose a stronger password — at least 8 characters.';
  }
  if (
    m.includes('invalid email') ||
    m.includes('email address is invalid') ||
    m.includes('unable to validate email')
  ) {
    return 'Please enter a valid email address.';
  }
  if (
    m.includes('provider') &&
    (m.includes('not enabled') || m.includes('disabled') || m.includes('unsupported'))
  ) {
    return 'This sign-in method is not available yet. Please use your email and password.';
  }
  if (
    m.includes('session') &&
    (m.includes('expired') || m.includes('missing') || m.includes('not found'))
  ) {
    return 'Your session has expired. Please sign in again.';
  }
  if (m.includes('signup') && m.includes('disabled')) {
    return 'New accounts are not open right now. Please sign in instead.';
  }

  if (context === 'register') return 'We could not create your account. Please try again.';
  if (context === 'reset') return 'Unable to complete your request. Please try again.';
  return GENERIC_ERROR_MESSAGE;
}

export { GENERIC_ERROR_MESSAGE };
