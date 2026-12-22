import { redirect } from 'next/navigation';

/**
 * Legacy route: phone-OTP sign-in was replaced by email + password.
 * Keep the old URL working as a permanent redirect to the new login page.
 */
export default function LegacySignInPage() {
  redirect('/auth/login');
}
