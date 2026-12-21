'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { OtpFlow } from '@/components/otp-flow';
import { getBrowserClient } from '@/lib/supabase/client';
import { AlertIcon } from '@/components/icons';

/**
 * Optional customer sign-in (phone OTP). After verification the customer is
 * asked for a display name (stored on their own profile only) and can then
 * see their own booking requests. Browsing never requires sign-in.
 */
export default function SignInPage() {
  const router = useRouter();
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [displayName, setDisplayName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleVerified = async (phoneE164: string) => {
    setError(null);
    const supabase = getBrowserClient();
    if (!supabase) return;

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setError('Verification succeeded but no session was created. Please try again.');
      return;
    }

    // Existing profile? Skip the name step.
    const { data: profile } = await supabase
      .from('customer_profiles')
      .select('display_name')
      .eq('id', user.id)
      .maybeSingle();

    if (profile?.display_name) {
      router.push('/account/bookings');
      return;
    }

    setVerifiedPhone(phoneE164);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const name = displayName.trim();
    if (name.length < 1 || name.length > 100) {
      setError('Please enter your name (up to 100 characters).');
      return;
    }

    const supabase = getBrowserClient();
    if (!supabase || !verifiedPhone) return;

    setBusy(true);
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setBusy(false);
      setError('Your session expired. Please sign in again.');
      return;
    }

    const { error: upsertError } = await supabase.from('customer_profiles').upsert({
      id: user.id,
      phone_e164: verifiedPhone,
      display_name: name,
    });

    setBusy(false);

    if (upsertError) {
      setError('Could not save your profile. You can still continue without it.');
      return;
    }

    router.push('/account/bookings');
  };

  return (
    <div className="mx-auto max-w-md px-4 pb-10 pt-12 sm:px-6">
      <div className="mb-6 text-center">
        <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
          Optional
        </p>
        <h1 className="mt-3 font-serif text-3xl text-ink">Sign in</h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Sign in with a one-time code to save your details and see your own booking requests. You
          can browse and book as a guest without an account.
        </p>
      </div>

      {!verifiedPhone ? (
        <OtpFlow mode="customer" onVerified={handleVerified} />
      ) : (
        <form onSubmit={saveProfile} className="glass p-6">
          <p className="text-sm text-ink-soft">
            Verified <span className="font-medium text-ink">{verifiedPhone}</span>
          </p>
          <label htmlFor="profile-name" className="label mt-4">
            Your name
          </label>
          <input
            id="profile-name"
            className="input"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={100}
            autoComplete="name"
            required
            autoFocus
          />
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
            {busy ? 'Saving…' : 'Continue'}
          </button>
        </form>
      )}
    </div>
  );
}
