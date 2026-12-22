'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { reportClientError } from '@/lib/error-report';
import { GENERIC_ERROR_MESSAGE } from '@/lib/error-log';

/**
 * Route-level error boundary. Visitors see ONE clean message — technical
 * detail (error objects, stack traces, database text) goes only to the
 * admin-only error log via the client-error reporter.
 */
export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError({
      category: 'frontend',
      message: error.message,
      details: { digest: error.digest, boundary: 'route' },
    });
  }, [error]);

  return (
    <div className="mx-auto max-w-md px-4 pb-10 pt-16 text-center sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
        Roli Makeover
      </p>
      <h1 className="mt-3 font-serif text-3xl text-ink">Something went wrong</h1>
      <p className="mt-3 text-sm leading-relaxed text-ink-soft">
        {GENERIC_ERROR_MESSAGE} If the problem continues, please call the salon and we will be happy
        to help.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={reset} className="btn-primary">
          Try again
        </button>
        <Link href="/" className="btn-secondary">
          Back to home
        </Link>
      </div>
    </div>
  );
}
