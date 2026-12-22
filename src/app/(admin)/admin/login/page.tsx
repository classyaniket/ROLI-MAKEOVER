import Link from 'next/link';
import { redirect } from 'next/navigation';
import { requireAdmin } from '@/lib/auth/admin';
import { getServerClient } from '@/lib/supabase/server';
import { DeniedScreen } from '@/components/admin/access-screens';
import { AuthShell } from '@/components/auth/auth-shell';
import { LoginForm } from '@/components/auth/login-form';

// Session/allowlist checks happen per request.
export const dynamic = 'force-dynamic';

/**
 * Dedicated admin login route. Not linked prominently anywhere public —
 * only a discreet footer "Admin" link points here.
 *
 * Order of checks (all server-side):
 *  1. Already an allowlisted admin? → dashboard.
 *  2. Signed in but NOT allowlisted? → denied screen.
 *  3. No session → email/password form. Any account may attempt
 *     sign-in; only the two verified-email admins pass step 1 afterwards.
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
      if (admin.error === 'forbidden') return <DeniedScreen email={user.email ?? undefined} />;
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
            Email sign-in needs a Supabase project. Set the environment variables listed in{' '}
            <code className="text-champagne-600">.env.example</code> and run the migrations — see
            the README.
          </p>
          <Link href="/" className="btn-secondary mt-6">
            Back to site
          </Link>
        </div>
      </div>
    );
  }

  return (
    <AuthShell
      eyebrow="Restricted area"
      title="Admin login"
      footer={
        <Link href="/" className="underline-offset-2 hover:underline">
          ← Back to website
        </Link>
      }
    >
      <LoginForm variant="admin" />
    </AuthShell>
  );
}
