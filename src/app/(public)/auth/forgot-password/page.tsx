import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { ForgotPasswordForm } from '@/components/auth/password-reset-forms';

export const metadata: Metadata = {
  title: 'Forgot your password',
  description: 'Request a secure password-reset link for your Roli Makeover account.',
};

export default function ForgotPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password help"
      title="Forgot your password?"
      subtitle="Enter the email address you registered with and we will send you a secure link to choose a new password."
      footer={
        <Link href="/auth/login" className="underline-offset-2 hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <ForgotPasswordForm />
    </AuthShell>
  );
}
