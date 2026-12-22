import Link from 'next/link';
import { SignOutButton } from '@/components/sign-out-button';
import { ShieldIcon } from '@/components/icons';

/**
 * Server-rendered screens for admin access outcomes.
 * The authorisation decision always comes from requireAdmin() (server-side,
 * verified-email allowlist) — never from client state.
 */

export function NotConfiguredScreen() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="glass p-8">
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-600">
          <ShieldIcon />
        </div>
        <h1 className="font-serif text-2xl text-ink">Admin is not configured yet</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          The dashboard needs a Supabase project with <strong>email authentication</strong>. Create
          a Supabase project, run the migrations in{' '}
          <code className="text-champagne-600">supabase/migrations/</code> in order (0005 seeds the
          two admin emails), and set these environment variables:
        </p>
        <ul className="mt-4 list-inside list-disc space-y-1.5 font-mono text-xs text-ink-soft">
          <li>NEXT_PUBLIC_SUPABASE_URL</li>
          <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
          <li>SUPABASE_SERVICE_ROLE_KEY (server only)</li>
          <li>NEXT_PUBLIC_SITE_URL</li>
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          In the Supabase dashboard also enable <strong>Email</strong> under Authentication →
          Providers (phone stays disabled), optionally configure the <strong>Google</strong>{' '}
          provider, and add this site&apos;s URLs to Authentication → URL Configuration. See the
          project README for the full setup guide.
        </p>
        <div className="mt-6 flex gap-3">
          <Link href="/" className="btn-secondary">
            Back to site
          </Link>
        </div>
      </div>
    </div>
  );
}

export function DeniedScreen({ email }: { email?: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="glass p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blush-100 text-blush-600">
          <ShieldIcon />
        </div>
        <h1 className="font-serif text-2xl text-ink">Not authorised</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
          {email ? (
            <>
              The account <span className="font-medium text-ink">{email}</span> is not on this
              site&apos;s admin allowlist. Dashboard access is limited to the two authorised salon
              admins. Your account works normally as a customer account.
            </>
          ) : (
            <>Dashboard access is limited to the two authorised salon admins.</>
          )}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          If you believe you should have access, ask an existing admin — allowlist changes are made
          directly in the database, never from the browser.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <SignOutButton className="btn-secondary" />
          <Link href="/" className="btn-ghost">
            Back to site
          </Link>
        </div>
      </div>
    </div>
  );
}
