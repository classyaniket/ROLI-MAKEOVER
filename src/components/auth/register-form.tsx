'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getBrowserClient } from '@/lib/supabase/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { registerSchema } from '@/lib/validation';
import { normalizeEmail } from '@/lib/auth/email';
import { describeAuthError } from '@/lib/auth/messages';
import { reportClientError } from '@/lib/error-report';
import { PasswordField } from '@/components/auth/password-field';
import { AlertIcon, CheckIcon } from '@/components/icons';

/**
 * Customer registration: full name + email + password (+ confirmation).
 * The profile row (id, email, display name) is created by the database
 * trigger on auth.users — never trusted from the client. Registering with
 * any email creates a normal customer; admin rights come only from the
 * server-side email allowlist.
 */
export function RegisterForm() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateAuthForm(registerSchema, { fullName, email, password, confirmPassword });
    if (!check.ok) {
      setError(check.message);
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Registration is not available right now. Please try again later.');
      return;
    }

    setBusy(true);
    const callback = new URL('/auth/callback', window.location.origin);
    callback.searchParams.set('next', '/account/bookings');
    const { data, error: signUpError } = await supabase.auth.signUp({
      email: normalizeEmail(check.data.email),
      password: check.data.password,
      options: {
        data: { full_name: check.data.fullName },
        emailRedirectTo: callback.toString(),
      },
    });
    setBusy(false);

    if (signUpError) {
      reportClientError({
        category: 'auth',
        message: signUpError.message,
        details: { context: 'register' },
      });
      setError(describeAuthError(signUpError.message, 'register'));
      return;
    }

    // Enumeration-safe duplicate: Supabase returns a user with no identities.
    if (data.user && (data.user.identities?.length ?? 0) === 0) {
      setError('An account with this email already exists. Try signing in instead.');
      return;
    }

    if (data.session) {
      // Email confirmation disabled on this project → straight in.
      router.push('/account/bookings');
      router.refresh();
      return;
    }

    // Confirmation required (the production setting): ask them to verify.
    setCheckEmail(true);
  };

  if (checkEmail) {
    return (
      <div className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-champagne-100 text-champagne-700">
          <CheckIcon className="h-6 w-6" />
        </span>
        <h2 className="font-serif text-xl text-ink">Almost done</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          We sent a verification link to{' '}
          <span className="font-medium text-ink">{normalizeEmail(email)}</span>. Open it to confirm
          your email address, then sign in.
        </p>
        <Link href="/auth/login" className="btn-primary mt-5 w-full">
          Go to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <label htmlFor="register-name" className="label">
        Full name
      </label>
      <input
        id="register-name"
        className="input"
        type="text"
        autoComplete="name"
        placeholder="Your full name"
        maxLength={100}
        value={fullName}
        onChange={(e) => setFullName(e.target.value)}
        required
      />

      <label htmlFor="register-email" className="label mt-4">
        Email address
      </label>
      <input
        id="register-email"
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
          id="register-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="new-password"
          placeholder="At least 8 characters"
        />
      </div>

      <div className="mt-4">
        <PasswordField
          id="register-confirm"
          label="Confirm password"
          value={confirmPassword}
          onChange={setConfirmPassword}
          autoComplete="new-password"
          placeholder="Repeat your password"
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
        {busy ? 'Creating account…' : 'Create account'}
      </button>

      <p className="mt-4 text-center text-xs leading-relaxed text-ink-faint">
        We will email you a verification link to confirm this address. Your password is stored
        securely by our sign-in provider — never on this website.
      </p>
    </form>
  );
}
