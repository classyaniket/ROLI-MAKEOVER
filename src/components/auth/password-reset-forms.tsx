'use client';

import { useEffect, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { forgotPasswordSchema, resetPasswordSchema } from '@/lib/validation';
import { normalizeEmail } from '@/lib/auth/email';
import { describeAuthError } from '@/lib/auth/messages';
import { reportClientError } from '@/lib/error-report';
import { PasswordField } from '@/components/auth/password-field';
import { AlertIcon, CheckIcon } from '@/components/icons';

/**
 * Step 1 — request a reset email. The response shown is identical whether
 * or not an account exists for the address (no account enumeration).
 */
export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateAuthForm(forgotPasswordSchema, { email });
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Password reset is not available right now. Please try again later.');
      return;
    }

    setBusy(true);
    const redirectTo = new URL('/auth/reset-password', window.location.origin).toString();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(
      normalizeEmail(check.data.email),
      {
        redirectTo,
      },
    );
    setBusy(false);

    if (resetError) {
      reportClientError({
        category: 'auth',
        message: resetError.message,
        details: { context: 'forgot-password' },
      });
      setError(describeAuthError(resetError.message, 'reset'));
      return;
    }
    setSent(true);
  };

  if (sent) {
    return (
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-700">
          <CheckIcon className="h-6 w-6" />
        </span>
        <h2 className="font-serif text-xl text-ink">Check your inbox</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          If an account exists for that email address, we have sent a link to choose a new password.
          The link expires soon — please also check your spam folder.
        </p>
        <Link href="/auth/login" className="btn-secondary mt-5 w-full">
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="forgot-email" className="label">
        Email address
      </label>
      <input
        id="forgot-email"
        className="input"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        required
      />

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
        {busy ? 'Sending…' : 'Send reset link'}
      </button>
    </form>
  );
}

/**
 * Step 2 — arrive from the emailed link (via /auth/callback, which exchanges
 * the one-time code for a recovery session), then set a new password.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [state, setState] = useState<'checking' | 'ready' | 'invalid'>('checking');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!supabase) {
      setState('invalid');
      return;
    }
    let cancelled = false;
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (cancelled) return;
      if (event === 'PASSWORD_RECOVERY' || session) setState('ready');
    });
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) setState('ready');
      else if (!cancelled) setState((s) => (s === 'ready' ? s : 'invalid'));
    });
    return () => {
      cancelled = true;
      sub.subscription.unsubscribe();
    };
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateAuthForm(resetPasswordSchema, { password, confirmPassword });
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Unable to complete your request. Please try again.');
      return;
    }

    setBusy(true);
    const { error: updateError } = await supabase.auth.updateUser({
      password: check.data.password,
    });
    if (updateError) {
      setBusy(false);
      reportClientError({
        category: 'auth',
        message: updateError.message,
        details: { context: 'reset-password' },
      });
      setError(describeAuthError(updateError.message, 'reset'));
      return;
    }

    // Password changed: end the recovery session and ask for a fresh sign-in.
    await supabase.auth.signOut();
    router.push('/auth/login?message=password_updated');
    router.refresh();
  };

  if (state === 'checking') {
    return <p className="text-center text-sm text-ink-soft">Checking your reset link…</p>;
  }

  if (state === 'invalid') {
    return (
      <div className="text-center">
        <p className="text-sm leading-relaxed text-ink-soft">
          This reset link is invalid or has expired. Please request a new one and open it from your
          inbox.
        </p>
        <Link href="/auth/forgot-password" className="btn-primary mt-5 w-full">
          Request a new reset link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <PasswordField
        id="reset-password"
        label="New password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        placeholder="At least 8 characters"
      />
      <div className="mt-4">
        <PasswordField
          id="reset-confirm"
          label="Confirm new password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          placeholder="Repeat your new password"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
        >
          <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
          {error}
        </p>
      )}

      <button type="submit" disabled={busy} className="btn-primary mt-5 w-full">
        {busy ? 'Updating…' : 'Set new password'}
      </button>
    </form>
  );
}
