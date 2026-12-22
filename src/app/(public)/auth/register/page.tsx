import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { authLinkClass } from '@/components/auth/notice';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Create account',
  description:
    'Create a Roli Makeover account with your email address to follow your booking requests.',
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Create your account"
      subtitle="Follow your booking requests in one place."
      footer={
        <>
          Already have an account?{' '}
          <Link href="/auth/login" className={authLinkClass}>
            Login
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
