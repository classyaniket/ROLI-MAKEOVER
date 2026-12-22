'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { postAuth } from '@/lib/auth/client';
import { normalizeEmail } from '@/lib/auth/email';
import { validateAuthForm } from '@/lib/auth/validate';
import { registerSchema } from '@/lib/validation';
import { CheckIcon } from '@/components/icons';
import { Notice, authLinkClass } from '@/components/auth/notice';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import { TextField } from '@/components/auth/text-field';

type Outcome = 'created' | 'confirm_email' | 'confirm_existing';

const HEADINGS: Record<Outcome, string> = {
  created: 'Your account is ready',
  confirm_email: 'Confirm your email',
  confirm_existing: 'You had already started signing up',
};

/** Customer registration. The account itself is created on the server. */
export function RegisterForm() {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const values = { fullName, email, password, confirmPassword };
    const check = validateAuthForm(registerSchema, values);
    if (!check.ok) {
      setError({ message: check.message });
      return;
    }

    setBusy(true);
    const result = await postAuth<{ status: Outcome }>('register', values);
    setBusy(false);
    if (!result.ok) {
      setError({ message: result.error, code: result.code });
      return;
    }
    setPassword('');
    setConfirmPassword('');
    setOutcome(result.data.status);
  };

  if (outcome) {
    const address = <span className="break-all font-medium text-ink">{normalizeEmail(email)}</span>;
    return (
      <div role="status" className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-maroon-50 text-maroon">
          <CheckIcon className="h-6 w-6" />
        </span>
        <h2 className="font-serif text-xl text-ink">{HEADINGS[outcome]}</h2>
        <div className="mt-2 space-y-3 text-sm leading-relaxed text-ink-soft">
          {outcome === 'created' && <p>You can now log in with your email and password.</p>}
          {outcome === 'confirm_email' && (
            <p>
              We sent a confirmation link to {address}. Open it, then log in. Please check your spam
              folder too.
            </p>
          )}
          {outcome === 'confirm_existing' && (
            <>
              <p>
                {address} was registered earlier but never confirmed, so we sent a new confirmation
                link.
              </p>
              <p>
                For your security, the password you entered now was <strong>not</strong> saved. If
                you do not remember the first one, reset it after confirming.
              </p>
            </>
          )}
        </div>
        <Link href="/auth/login" className="btn-maroon mt-5 w-full">
          Go to Login
        </Link>
        {outcome === 'confirm_existing' && (
          <Link href="/auth/forgot-password" className="btn-secondary mt-3 w-full">
            Reset Password
          </Link>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField
        id="register-name"
        label="Full Name"
        autoComplete="name"
        placeholder="Your full name"
        maxLength={100}
        value={fullName}
        onChange={setFullName}
      />
      <TextField
        id="register-email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={setEmail}
      />
      <PasswordField
        id="register-password"
        label="Password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        placeholder="At least 8 characters"
      />
      <PasswordField
        id="register-confirm"
        label="Confirm Password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        placeholder="Repeat your password"
      />

      {error && (
        <Notice kind="error">
          {error.message}
          {error.code === 'user_already_exists' && (
            <span className="mt-1.5 flex gap-4">
              <Link href="/auth/login" className={authLinkClass}>
                Login
              </Link>
              <Link href="/auth/forgot-password" className={authLinkClass}>
                Reset password
              </Link>
            </span>
          )}
        </Notice>
      )}

      <SubmitButton busy={busy} busyLabel="Creating account…">
        Create Account
      </SubmitButton>
    </form>
  );
}
