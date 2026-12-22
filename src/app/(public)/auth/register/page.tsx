import type { Metadata } from 'next';
import Link from 'next/link';
import { AuthShell } from '@/components/auth/auth-shell';
import { RegisterForm } from '@/components/auth/register-form';

export const metadata: Metadata = {
  title: 'Create account',
  description:
    'Create a Roli Makeover account with your email address to follow your booking requests.',
};

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string | string[] }>;
}) {
  const params = await searchParams;
  const rawNext = Array.isArray(params.next) ? params.next[0] : params.next;
  const next =
    rawNext && rawNext.startsWith('/') && !rawNext.startsWith('//') ? rawNext : undefined;

  return (
    <AuthShell
      eyebrow="Roli Makeover & Beauty Salon"
      title="Create your account"
      subtitle="Your name, email and a password — that is all it takes. We will email you a verification link to confirm your address."
      footer={
        <>
          Already have an account?{' '}
          <Link
            href={next ? `/auth/login?next=${encodeURIComponent(next)}` : '/auth/login'}
            className="font-medium text-champagne-700 underline-offset-2 hover:underline"
          >
            Sign in
          </Link>
          <span className="mx-2 text-ink-faint">·</span>
          <Link href="/" className="underline-offset-2 hover:underline">
            Back to home
          </Link>
        </>
      }
    >
      <RegisterForm />
    </AuthShell>
  );
}
