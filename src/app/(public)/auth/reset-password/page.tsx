import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { ResetPasswordForm } from '@/components/auth/password-reset-forms';

export const metadata: Metadata = {
  title: 'Set a new password',
  description: 'Choose a new password for your Roli Makeover account.',
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <AuthShell
      eyebrow="Password help"
      title="Choose a new password"
      subtitle="Use at least 8 characters. After updating, you will sign in again with your new password."
      footer={
        <Link href="/auth/login" className="underline-offset-2 hover:underline">
          ← Back to sign in
        </Link>
      }
    >
      <ResetPasswordForm />
    </AuthShell>
  );
}
