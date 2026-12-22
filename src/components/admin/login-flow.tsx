'use client';

import type { FormEvent } from 'react';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { loginSchema } from '@/lib/validation';
import { normalizeEmail } from '@/lib/auth/email';
import { describeAuthError } from '@/lib/auth/messages';
import { reportClientError } from '@/lib/error-report';
import { GoogleButton } from '@/components/auth/google-button';
import { PasswordField } from '@/components/auth/password-field';
import { AlertIcon } from '@/components/icons';
import Link from 'next/link';
import { useState } from 'react';

/**
 * Admin sign-in: email + password (or Google), then the SERVER re-checks the
 * verified-email allowlist on /admin. This form grants nothing by itself —
 * a non-admin account lands on the dashboard's "Not authorised" screen.
 */
export function AdminLoginFlow() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateAuthForm(loginSchema, { email, password });
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Sign-in is not available right now. Please try again later.');
      return;
    }

    setBusy(true);
    const { error: signInError } = await supabase.auth.signInWithPassword({
      email: normalizeEmail(check.data.email),
      password: check.data.password,
    });
    setBusy(false);

    if (signInError) {
      reportClientError({
        category: 'auth',
        message: signInError.message,
        details: { context: 'admin-login' },
      });
      setError(describeAuthError(signInError.message, 'login'));
      return;
    }

    router.push('/admin');
    router.refresh();
  };

  return (
    <div>
      <form onSubmit={submit} noValidate className="glass-strong p-6 sm:p-7">
        <label htmlFor="admin-email" className="label">
          Email address
        </label>
        <input
          id="admin-email"
          className="input"
          type="email"
          autoComplete="email"
          placeholder="admin email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="mt-4">
          <PasswordField
            id="admin-password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </div>

        <div className="mt-2 text-right">
          <Link
            href="/auth/forgot-password"
            className="text-xs font-medium text-champagne-700 underline-offset-2 hover:underline"
          >
            Forgot your password?
          </Link>
        </div>

        {error && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        <button type="submit" disabled={busy} className="btn-primary mt-4 w-full">
          {busy ? 'Signing in…' : 'Sign in to dashboard'}
        </button>

        <div className="my-5 flex items-center gap-3" aria-hidden="true">
          <span className="h-px flex-1 bg-champagne-200/70" />
          <span className="text-xs uppercase tracking-wider text-ink-faint">or</span>
          <span className="h-px flex-1 bg-champagne-200/70" />
        </div>

        <GoogleButton next="/admin" onError={setError} />

        <p className="mt-4 text-center text-xs leading-relaxed text-ink-faint">
          Restricted area — only the two authorised admin email accounts may enter, verified on the
          server after sign-in.
        </p>
      </form>
    </div>
  );
}
