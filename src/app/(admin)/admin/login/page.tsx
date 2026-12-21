import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/admin';
import { getServerClient } from '@/lib/supabase/server';
import { DeniedScreen } from '@/components/admin/access-screens';
import { AdminLoginFlow } from '@/components/admin/login-flow';

// Session/allowlist checks happen per request.
export const dynamic = 'force-dynamic';

/**
 * Dedicated admin login route. Not linked prominently anywhere public —
 * only a discreet footer "Admin" link points here.
 *
 * Order of checks:
 *  1. Already an allowlisted admin? → dashboard.
 *  2. Signed in but NOT allowlisted? → denied screen (server-side decision).
 *  3. No session → phone OTP flow (any number may attempt; the allowlist
 *     check happens server-side after verification, never on this page).
 */
export default async function AdminLoginPage() {
  const supabase = await getServerClient();

  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const admin = await requireAdmin();
      if (admin.ok) redirect('/admin');
      if (admin.error === 'forbidden') return <DeniedScreen phone={user.phone ?? undefined} />;
      if (admin.error === 'not_configured') return null; // handled below
    }
  }

  const configured = Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  );

  if (!configured) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 sm:px-6">
        <div className="glass p-8 text-center">
          <h1 className="font-serif text-2xl text-ink">Admin login unavailable</h1>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            Phone OTP sign-in needs a Supabase project with Phone auth enabled. Set the environment
            variables listed in <code className="text-champagne-600">.env.example</code> and run the
            migrations — see the README.
          </p>
          <Link href="/" className="btn-secondary mt-6">
            Back to site
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-md px-4 py-14 sm:px-6">
      <div className="mb-6 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
          Restricted area
        </p>
        <h1 className="mt-3 font-serif text-3xl text-ink">Admin sign in</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Verify one of the two authorised phone numbers with a one-time code.
        </p>
      </div>
      <AdminLoginFlow />
      <p className="mt-6 text-center text-xs text-ink-faint">
        <Link href="/" className="underline-offset-2 hover:underline">
          ← Back to website
        </Link>
      </p>
    </div>
  );
}
