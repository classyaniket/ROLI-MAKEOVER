'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { postAuth, takeLinkResult } from '@/lib/auth/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { forgotPasswordSchema, resetPasswordSchema } from '@/lib/validation';
import { CheckIcon } from '@/components/icons';
import { Notice } from '@/components/auth/notice';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import { TextField } from '@/components/auth/text-field';

/**
 * Step 1 — request a reset email. The success message is identical whether or
 * not an account exists for the address.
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

    setBusy(true);
    const result = await postAuth('forgot-password', check.data);
    setBusy(false);
    if (!result.ok) setError(result.error);
    else setSent(true);
  };

  if (sent) {
    return (
      <div role="status" className="text-center">
        <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-maroon-50 text-maroon">
          <CheckIcon className="h-6 w-6" />
        </span>
        <h2 className="font-serif text-xl text-ink">Check your inbox</h2>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          If an account exists for that email address, a link to choose a new password is on its
          way. It works once and expires within an hour. Please check your spam folder too.
        </p>
        <Link href="/auth/login" className="btn-secondary mt-5 w-full">
          Back to Login
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField
        id="forgot-email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={setEmail}
      />
      {error && <Notice kind="error">{error}</Notice>}
      <SubmitButton busy={busy} busyLabel="Sending…">
        Send Reset Link
      </SubmitButton>
    </form>
  );
}

/**
 * Step 2 — opened from the emailed link. The one-time tokens live in memory
 * only and go straight to the server together with the new password.
 */
export function ResetPasswordForm() {
  const router = useRouter();
  const [tokens, setTokens] = useState<{ accessToken: string; refreshToken: string } | null>(null);
  const [checking, setChecking] = useState(true);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const read = useRef(false);

  useEffect(() => {
    // The link can only be read once (effects run twice in development).
    if (read.current) return;
    read.current = true;
    const link = takeLinkResult();
    if (link.type === 'recovery' && link.accessToken && link.refreshToken) {
      setTokens({ accessToken: link.accessToken, refreshToken: link.refreshToken });
    }
    setChecking(false);
  }, []);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const check = validateAuthForm(resetPasswordSchema, { password, confirmPassword });
    if (!check.ok) {
      setError(check.message);
      return;
    }

    setBusy(true);
    const result = await postAuth('reset-password', { password: check.data.password, ...tokens });
    if (!result.ok) {
      setBusy(false);
      setError(result.error);
      return;
    }
    router.push('/auth/login?message=password_updated');
    router.refresh();
  };

  if (checking) {
    return (
      <p role="status" className="text-center text-sm text-ink-soft">
        Checking your reset link…
      </p>
    );
  }

  if (!tokens) {
    return (
      <div className="text-center">
        <p className="text-sm leading-relaxed text-ink-soft">
          This reset link is invalid, already used or expired. Please request a new one and open the
          latest email.
        </p>
        <Link href="/auth/forgot-password" className="btn-maroon mt-5 w-full">
          Request a new link
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <PasswordField
        id="reset-password"
        label="New Password"
        value={password}
        onChange={setPassword}
        autoComplete="new-password"
        placeholder="At least 8 characters"
      />
      <PasswordField
        id="reset-confirm"
        label="Confirm New Password"
        value={confirmPassword}
        onChange={setConfirmPassword}
        autoComplete="new-password"
        placeholder="Repeat your new password"
      />
      {error && <Notice kind="error">{error}</Notice>}
      <SubmitButton busy={busy} busyLabel="Updating…">
        Set New Password
      </SubmitButton>
    </form>
  );
}
