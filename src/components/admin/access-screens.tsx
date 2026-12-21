import Link from 'next/link';
import { SignOutButton } from '@/components/sign-out-button';
import { ShieldIcon } from '@/components/icons';

/**
 * Server-rendered screens for admin access outcomes.
 * The allowlist decision always comes from requireAdmin() (server-side).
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
          The dashboard needs a Supabase project. To enable it, create a Supabase project, run the
          migrations in <code className="text-champagne-600">supabase/migrations/</code> in order,
          enable <strong>Phone (SMS) auth</strong>, and set these environment variables:
        </p>
        <ul className="mt-4 list-inside list-disc space-y-1.5 font-mono text-xs text-ink-soft">
          <li>NEXT_PUBLIC_SUPABASE_URL</li>
          <li>NEXT_PUBLIC_SUPABASE_ANON_KEY</li>
          <li>SUPABASE_SERVICE_ROLE_KEY (server only)</li>
        </ul>
        <p className="mt-4 text-sm text-ink-soft">
          See the project README for the full setup guide, including how the two admin phone numbers
          are allowlisted.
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

export function DeniedScreen({ phone }: { phone?: string }) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <div className="glass p-8 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-blush-100 text-blush-600">
          <ShieldIcon />
        </div>
        <h1 className="font-serif text-2xl text-ink">Not authorised</h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-ink-soft">
          {phone ? (
            <>
              The number <span className="font-medium text-ink">{phone}</span> is not on this
              site&apos;s admin allowlist. Access is limited to the two authorised salon numbers.
            </>
          ) : (
            <>Access is limited to the two authorised admin phone numbers.</>
          )}
        </p>
        <p className="mt-2 text-sm text-ink-soft">
          If you believe you should have access, ask an existing admin to add your number directly
          in the database.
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
