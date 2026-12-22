'use client';

import { useState, type FormEvent } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';
import { normalizePhoneE164 } from '@/lib/phone';
import { AlertIcon } from '@/components/icons';

interface OtpFlowProps {
  /** Called after a successful OTP verification. */
  onVerified: (phoneE164: string) => void | Promise<void>;
  /** Heading copy differs between admin login and customer sign-in. */
  mode: 'admin' | 'customer';
}

const RESEND_COOLDOWN = 45; // seconds — client-side resend limit

/**
 * Turns raw Supabase Auth errors into actionable, plain-language guidance.
 * "Unsupported phone number" etc. almost always means the Phone/SMS provider
 * is not configured on the Supabase project yet — not a bad number.
 */
export function describeOtpSendError(message: string): string {
  const m = message.toLowerCase();
  if (m.includes('rate') || m.includes('limit')) {
    return 'Too many codes requested. Please wait a minute and try again.';
  }
  if (
    m.includes('unsupported') ||
    m.includes('not enabled') ||
    m.includes('provider') ||
    m.includes('disabled') ||
    m.includes('sms')
  ) {
    return (
      'Phone sign-in is not enabled on the server yet. The admin must enable it in ' +
      'Supabase → Authentication → Providers → Phone (or add a test phone number), ' +
      'then try again. Your number format is fine.'
    );
  }
  return `Could not send the code: ${message}`;
}

/**
 * Supabase phone-OTP flow (send code → verify code).
 * Works for both customer sign-in and admin login; authorisation is decided
 * server-side AFTER verification, never on this screen.
 */
export function OtpFlow({ onVerified, mode }: OtpFlowProps) {
  const [step, setStep] = useState<'phone' | 'code'>('phone');
  const [phone, setPhone] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  const notConfigured = !getBrowserClient();

  const startCooldown = () => {
    setCooldown(RESEND_COOLDOWN);
    const timer = window.setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) window.clearInterval(timer);
        return c - 1;
      });
    }, 1000);
  };

  const sendCode = async (e?: FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfo(null);

    const normalized = normalizePhoneE164(phone);
    if (!normalized) {
      setError('Enter a valid 10-digit mobile number — with or without +91, e.g. 98765 43210.');
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Phone sign-in is not configured yet (missing Supabase environment variables).');
      return;
    }

    setBusy(true);
    const { error: sendError } = await supabase.auth.signInWithOtp({ phone: normalized });
    setBusy(false);

    if (sendError) {
      setError(describeOtpSendError(sendError.message));
      return;
    }

    setStep('code');
    setInfo(`We sent a 6-digit code to ${normalized}.`);
    startCooldown();
  };

  const verify = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

    const normalized = normalizePhoneE164(phone);
    if (!normalized || !/^\d{6}$/.test(token)) {
      setError('Enter the 6-digit code from the SMS.');
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase) {
      setError('Phone sign-in is not configured yet.');
      return;
    }

    setBusy(true);
    const { data, error: verifyError } = await supabase.auth.verifyOtp({
      phone: normalized,
      token: token.trim(),
      type: 'sms',
    });
    setBusy(false);

    if (verifyError || !data.session) {
      setError(verifyError?.message ?? 'That code is not valid or has expired. Request a new one.');
      return;
    }

    await onVerified(normalized);
  };

  if (notConfigured) {
    return (
      <div className="glass p-6" role="status">
        <p className="font-medium text-ink">Sign-in is not configured yet</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">
          This site needs a Supabase project with Phone (SMS) auth enabled. The administrator can
          add the environment variables described in{' '}
          <code className="text-champagne-600">.env.example</code> to enable OTP sign-in.
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={step === 'phone' ? sendCode : verify} noValidate className="glass p-6">
      {step === 'phone' ? (
        <>
          <label htmlFor="otp-phone" className="label">
            Phone number
          </label>
          <div className="flex items-stretch gap-2">
            <span
              aria-hidden="true"
              className="glass-pill flex shrink-0 items-center px-3.5 text-sm font-medium text-ink-soft"
            >
              +91
            </span>
            <input
              id="otp-phone"
              className="input flex-1"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="98765 43210"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>
          <p className="mt-1.5 text-xs text-ink-faint">
            Works with or without +91 — we fix the format automatically.
          </p>
          <button type="submit" disabled={busy || cooldown > 0} className="btn-primary mt-4 w-full">
            {busy ? 'Sending…' : cooldown > 0 ? `Resend in ${cooldown}s` : 'Send code'}
          </button>
          {cooldown > 0 && (
            <button
              type="button"
              onClick={() => sendCode()}
              disabled={busy}
              className="btn-ghost mt-2 w-full"
            >
              Resend code
            </button>
          )}
        </>
      ) : (
        <>
          <label htmlFor="otp-token" className="label">
            6-digit code
          </label>
          <input
            id="otp-token"
            className="input text-center font-mono text-lg tracking-[0.4em]"
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={token}
            onChange={(e) => setToken(e.target.value.replace(/\D/g, ''))}
            required
            autoFocus
          />
          <button type="submit" disabled={busy} className="btn-primary mt-4 w-full">
            {busy ? 'Verifying…' : 'Verify & continue'}
          </button>
          <button
            type="button"
            onClick={() => {
              setStep('phone');
              setToken('');
              setInfo(null);
            }}
            className="btn-ghost mt-2 w-full"
          >
            Use a different number
          </button>
        </>
      )}

      {info && (
        <p className="mt-3 rounded-xl bg-champagne-100/80 p-3 text-sm text-ink-soft" role="status">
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

      <p className="mt-4 text-center text-xs text-ink-faint">
        {mode === 'admin'
          ? 'Admin access is limited to two authorised phone numbers and verified server-side.'
          : 'Sign-in is optional — you can browse and send requests without an account.'}
      </p>
    </form>
  );
}
