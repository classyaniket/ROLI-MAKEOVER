'use client';

import { useEffect } from 'react';
import { reportClientError } from '@/lib/error-report';

/**
 * Global client error capture: uncaught exceptions + unhandled promise
 * rejections are reported (sanitized) to the admin-only error log.
 * Reporting is fire-and-forget — failures never affect the visitor.
 */
export function ErrorReporter() {
  useEffect(() => {
    const onError = (event: ErrorEvent) => {
      reportClientError({
        category: 'frontend',
        message: event.message || 'Uncaught client error',
        details: {
          source: event.filename ? event.filename.split('/').pop() : undefined,
          line: event.lineno,
        },
      });
    };
    const onRejection = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      reportClientError({
        category: 'frontend',
        message: reason instanceof Error ? reason.message : 'Unhandled promise rejection',
        details: { kind: 'unhandledrejection' },
      });
    };
    window.addEventListener('error', onError);
    window.addEventListener('unhandledrejection', onRejection);
    return () => {
      window.removeEventListener('error', onError);
      window.removeEventListener('unhandledrejection', onRejection);
    };
  }, []);

  return null;
}
