'use client';

import { useState } from 'react';
import { getBrowserClient } from '@/lib/supabase/client';
import { describeAuthError } from '@/lib/auth/messages';
import { reportClientError } from '@/lib/error-report';

function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true" focusable="false">
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.9-.1-1.5-.3-2.2H12v4.3h6.5c-.1 1.1-.8 2.7-2.4 3.8l3.7 2.9c2.3-2.1 3.7-5.1 3.7-8.8z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.2 0 5.9-1.1 7.9-2.9l-3.7-2.9c-1 .7-2.4 1.2-4.2 1.2-3.2 0-5.9-2.1-6.8-5L1.3 17.3C3.3 21.1 7.3 24 12 24z"
      />
      <path fill="#FBBC05" d="M5.2 14.4a7.2 7.2 0 010-4.8L1.3 6.7a12 12 0 000 10.6l3.9-2.9z" />
      <path
        fill="#EA4335"
        d="M12 4.7c1.8 0 3 .8 3.7 1.4l3.3-3.2C17.9 1.1 15.2 0 12 0 7.3 0 3.3 2.9 1.3 6.7l3.9 2.9c.9-2.8 3.6-4.9 6.8-4.9z"
      />
    </svg>
  );
}

interface GoogleButtonProps {
  /** Internal post-login destination (already sanitized by the page). */
  next?: string;
  onError?: (message: string) => void;
}

/**
 * "Continue with Google" via Supabase OAuth. The browser is redirected to
 * Google, then back to /auth/callback with a one-time code. Authorisation
 * (incl. the admin email allowlist) is decided server-side from the
 * verified session email — never here.
 */
export function GoogleButton({ next, onError }: GoogleButtonProps) {
  const [busy, setBusy] = useState(false);

  const fail = (message: string) => {
    setBusy(false);
    reportClientError({ category: 'auth', message, details: { provider: 'google' } });
    onError?.(describeAuthError(message, 'oauth'));
  };

  const signIn = async () => {
    setBusy(true);
    const supabase = getBrowserClient();
    if (!supabase) {
      fail('Sign-in is not available right now. Please try again later.');
      return;
    }
    const callback = new URL('/auth/callback', window.location.origin);
    if (next) callback.searchParams.set('next', next);
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: callback.toString(),
        queryParams: { access_type: 'offline', prompt: 'select_account' },
      },
    });
    if (error) fail(error.message);
    // On success the browser navigates away to Google — no state to update.
  };

  return (
    <button type="button" onClick={signIn} disabled={busy} className="btn-secondary w-full">
      <GoogleIcon className="h-5 w-5" />
      {busy ? 'Redirecting to Google…' : 'Continue with Google'}
    </button>
  );
}
