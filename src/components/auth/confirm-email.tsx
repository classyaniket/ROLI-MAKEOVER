'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { takeLinkResult } from '@/lib/auth/client';
import { CheckIcon } from '@/components/icons';
import { Notice } from '@/components/auth/notice';

/**
 * Landing point of the confirmation email. Supabase has already verified the
 * link; this shows the outcome and sends the customer on to the login page.
 */
export function ConfirmEmail() {
  const [state, setState] = useState<'checking' | 'confirmed' | 'failed'>('checking');
  const read = useRef(false);

  useEffect(() => {
    if (read.current) return;
    read.current = true;
    const link = takeLinkResult();
    setState(!link.failed && link.accessToken ? 'confirmed' : 'failed');
  }, []);

  if (state === 'checking') {
    return (
      <p role="status" className="text-center text-sm text-ink-soft">
        Checking your confirmation link…
      </p>
    );
  }

  if (state === 'failed') {
    return (
      <div className="space-y-5">
        <Notice kind="error">
          This link has expired or was already used. If you have opened it before, your email is
          probably confirmed — just log in. Otherwise the login page will let you send a new link.
        </Notice>
        <Link href="/auth/login" className="btn-maroon w-full">
          Go to Login
        </Link>
      </div>
    );
  }

  return (
    <div role="status" className="text-center">
      <span className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-maroon-50 text-maroon">
        <CheckIcon className="h-6 w-6" />
      </span>
      <h2 className="font-serif text-xl text-ink">Your email is confirmed</h2>
      <p className="mt-2 text-sm text-ink-soft">You can now log in with your email and password.</p>
      <Link href="/auth/login" className="btn-maroon mt-5 w-full">
        Go to Login
      </Link>
    </div>
  );
}
