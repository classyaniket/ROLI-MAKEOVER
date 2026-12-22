'use client';

import { useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { postAuth } from '@/lib/auth/client';
import { validateAuthForm } from '@/lib/auth/validate';
import { loginSchema } from '@/lib/validation';
import { Notice, authLinkClass } from '@/components/auth/notice';
import { PasswordField } from '@/components/auth/password-field';
import { SubmitButton } from '@/components/auth/submit-button';
import { TextField } from '@/components/auth/text-field';

interface LoginFormProps {
  /** Where a successful login lands. */
  next?: string;
  variant?: 'customer' | 'admin';
}

/**
 * Email + password login, for customers and admins alike. Logging in grants
 * nothing by itself: the server checks the admin allowlist on every request.
 */
export function LoginForm({ next, variant = 'customer' }: LoginFormProps) {
  const router = useRouter();
  const destination = next ?? (variant === 'admin' ? '/admin' : '/account/bookings');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<{ message: string; code?: string } | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState<'login' | 'resend' | null>(null);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);

    const check = validateAuthForm(loginSchema, { email, password });
    if (!check.ok) {
      setError({ message: check.message });
      return;
    }

    setBusy('login');
    const result = await postAuth('login', check.data);
    if (!result.ok) {
      setBusy(null);
      setError({ message: result.error, code: result.code });
      return;
    }
    router.push(destination);
    router.refresh();
  };

  const resend = async () => {
    setError(null);
    setBusy('resend');
    const result = await postAuth('resend-confirmation', { email });
    setBusy(null);
    if (!result.ok) setError({ message: result.error, code: result.code });
    else setInfo('Confirmation email sent. Please check your inbox and spam folder.');
  };

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <TextField
        id="login-email"
        label="Email Address"
        type="email"
        autoComplete="email"
        placeholder="you@example.com"
        value={email}
        onChange={setEmail}
      />
      <div>
        <PasswordField
          id="login-password"
          label="Password"
          value={password}
          onChange={setPassword}
          autoComplete="current-password"
        />
        <p className="mt-2 text-right text-sm">
          <Link href="/auth/forgot-password" className={authLinkClass}>
            Forgot Password?
          </Link>
        </p>
      </div>

      {info && <Notice kind="success">{info}</Notice>}
      {error && (
        <Notice kind="error">
          {error.message}
          {error.code === 'email_not_confirmed' && (
            <button
              type="button"
              onClick={resend}
              disabled={busy !== null}
              className={`mt-1 block ${authLinkClass}`}
            >
              {busy === 'resend' ? 'Sending…' : 'Send the confirmation email again'}
            </button>
          )}
        </Notice>
      )}

      <SubmitButton busy={busy === 'login'} busyLabel="Logging in…">
        Login
      </SubmitButton>

      {variant === 'admin' && (
        <p className="text-center text-xs leading-relaxed text-ink-soft">
          Restricted area. Access is limited to authorised salon administrators and is verified on
          the server.
        </p>
      )}
    </form>
  );
}
