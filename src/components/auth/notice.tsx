'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { AlertIcon, CheckIcon } from '@/components/icons';

/** Inline success / error message used by every auth form. */
export function Notice({ kind, children }: { kind: 'error' | 'success'; children: ReactNode }) {
  const error = kind === 'error';
  const ref = useRef<HTMLDivElement>(null);
  // On phones the message can land behind the bottom bar; bring it into view.
  useEffect(() => ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }), []);
  const Icon = error ? AlertIcon : CheckIcon;
  return (
    <div
      ref={ref}
      role={error ? 'alert' : 'status'}
      className={`flex scroll-mb-28 scroll-mt-24 items-start gap-2 rounded-xl border p-3 text-sm leading-relaxed ${
        error
          ? 'border-maroon/20 bg-maroon-50 text-maroon'
          : 'border-champagne-300 bg-champagne-100/80 text-ink'
      }`}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" />
      <div className="min-w-0">{children}</div>
    </div>
  );
}

export const authLinkClass = 'font-medium text-maroon underline underline-offset-2';
