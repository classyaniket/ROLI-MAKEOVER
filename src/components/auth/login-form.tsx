'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { loginSchema } from '@/lib/validation';
import { normalizeEmail } from '@/lib/auth/email';
import { describeAuthError } from '@/lib/auth/messages';
import { reportClientError } from '@/lib/error-report';
import { GoogleButton } from '@/components/auth/google-button';
import { PasswordField } from '@/components/auth/password-field';
import { AlertIcon, CheckIcon } from '@/components/icons';

interface LoginFormProps {
  /** Where a successful sign-in lands. Admin variant goes to the dashboard. */
  next?: string;
  variant?: 'customer' | 'admin';
}

/**
 * Email + password sign-in (Supabase Auth), with Google OAuth below.
 * Works for customers and admins alike — after sign-in the SERVER decides
 * authorisation (admin allowlist check in requireAdmin / RLS), never here.
 */
export function LoginForm({ next, variant = 'customer' }: LoginFormProps) {
  const router = useRouter();
  const destination = next ?? (variant === 'admin' ? '/admin' : '/account/bookings');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [needsConfirm, setNeedsConfirm] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setNeedsConfirm(false);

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
        details: { context: 'login', variant },
      });
      if (/not confirmed/i.test(signInError.message)) setNeedsConfirm(true);
      setError(describeAuthError(signInError.message, 'login'));
      return;
    }

    router.push(destination);
    router.refresh();
  };

  const resendConfirmation = async () => {
    setError(null);
    setInfo(null);
    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Sign-in is not available right now. Please try again later.');
      return;
    }
    setBusy(true);
    const callback = new URL('/auth/callback', window.location.origin);
    callback.searchParams.set('next', destination);
    const { error: resendError } = await supabase.auth.resend({
      type: 'signup',
      email: normalizeEmail(email),
      options: { emailRedirectTo: callback.toString() },
    });
    setBusy(false);
    if (resendError) {
      reportClientError({
        category: 'auth',
        message: resendError.message,
        details: { context: 'resend' },
      });
      setError(describeAuthError(resendError.message, 'resend'));
      return;
    }
    setInfo('Verification email sent — please check your inbox and confirm your email address.');
  };

  return (
    <div>
      <form onSubmit={submit} noValidate>
        <label htmlFor="login-email" className="label">
          Email address
        </label>
        <input
          id="login-email"
          className="input"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />

        <div className="mt-4">
          <PasswordField
            id="login-password"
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

        {info && (
          <p
            role="status"
            className="mt-3 flex items-start gap-2 rounded-xl bg-champagne-100/80 p-3 text-sm text-ink"
          >
            <CheckIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-700" />
            {info}
          </p>
        )}
        {error && (
          <p
            role="alert"
            className="mt-3 flex items-start gap-2 rounded-xl bg-blush-100 p-3 text-sm text-blush-600"
          >
            <AlertIcon className="mt-0.5 h-4 w-4 shrink-0" />
            {error}
          </p>
        )}

        {needsConfirm && (
          <button
            type="button"
            onClick={resendConfirmation}
            disabled={busy}
            className="btn-ghost mt-2 w-full text-sm"
          >
            Resend verification email
          </button>
        )}

        <button type="submit" disabled={busy} className="btn-primary mt-4 w-full">
          {busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-champagne-200/70" />
        <span className="text-xs uppercase tracking-wider text-ink-faint">or</span>
        <span className="h-px flex-1 bg-champagne-200/70" />
      </div>

      <GoogleButton
        next={destination}
        onError={(msg) => {
          setInfo(null);
          setError(msg);
        }}
      />

      <p className="mt-4 text-center text-xs leading-relaxed text-ink-faint">
        {variant === 'admin'
          ? 'Restricted area — access is limited to authorised salon administrators and is verified on the server.'
          : 'New to Roli Makeover? Create an account to save your details and follow your booking requests. You can also browse and book as a guest.'}
      </p>
    </div>
  );
}
