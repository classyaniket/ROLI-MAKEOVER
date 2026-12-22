import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { Notice, authLinkClass } from '@/components/auth/notice';
import { safeNext } from '@/lib/auth/navigation';

export const metadata: Metadata = {
  title: 'Login',
  description: 'Log in to Roli Makeover with your email address to view your booking requests.',
};

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[]; message?: string | string[] }>;
}) {
  const params = await searchParams;

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to see your booking requests."
      footer={
        <>
          New here?{' '}
          <Link href="/auth/register" className={authLinkClass}>
            Create an account
          </Link>
        </>
      }
    >
      {params.message === 'password_updated' && (
        <div className="mb-4">
          <Notice kind="success">
            Your password has been updated. Please log in with your new password.
          </Notice>
        </div>
      )}
      <LoginForm next={safeNext(params.next)} />
    </AuthShell>
  );
}
