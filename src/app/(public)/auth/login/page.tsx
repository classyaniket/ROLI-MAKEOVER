import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';
import { CheckIcon } from '@/components/icons';

export const metadata: Metadata = {
  title: 'Sign in',
  description: 'Sign in to Roli Makeover with your email address to view your booking requests.',
};

/** Only same-site paths are honoured as post-login targets (open-redirect safe). */
function safeNext(raw: string | string[] | undefined): string | undefined {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\'))
    return undefined;
  return value;
}

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string | string[];
    message?: string | string[];
    error?: string | string[];
  }>;
}) {
  const params = await searchParams;
  const next = safeNext(params.next);
  const message = Array.isArray(params.message) ? params.message[0] : params.message;
  const errorParam = Array.isArray(params.error) ? params.error[0] : params.error;

  return (
    <AuthShell
      eyebrow="Roli Makeover & Beauty Salon"
      title="Welcome back"
      subtitle="Sign in with your email and password — or continue with Google — to see your booking requests."
      footer={
        <>
          New to Roli Makeover?{' '}
          <Link
            href={next ? `/auth/register?next=${encodeURIComponent(next)}` : '/auth/register'}
            className="font-medium text-champagne-700 underline-offset-2 hover:underline"
          >
            Create an account
          </Link>
          <span className="mx-2 text-ink-faint">·</span>
          <Link href="/" className="underline-offset-2 hover:underline">
            Back to home
          </Link>
        </>
      }
    >
      {message === 'password_updated' && (
        <p
          role="status"
          className="mb-4 flex items-start gap-2 rounded-xl bg-champagne-100/80 p-3 text-sm text-ink"
        >
          <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-700" />
          Your password has been updated. Please sign in with your new password.
        </p>
      )}
      {errorParam === 'signin_failed' && (
        <p role="alert" className="mb-4 rounded-xl bg-blush-100 p-3 text-sm text-blush-600">
          We could not complete that sign-in. Please try again with your email and password.
        </p>
      )}
      <LoginForm next={next} />
    </AuthShell>
  );
}
