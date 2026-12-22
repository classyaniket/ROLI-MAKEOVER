import type { ReactNode } from 'react';
import { LogoMark } from '@/components/logo-mark';

/**
 * Premium shared chrome for the customer + admin authentication pages.
 * Server-component friendly (no hooks) — forms are separate client parts.
 */
export function AuthShell({
  eyebrow,
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="mx-auto max-w-md px-4 pb-10 pt-10 sm:px-6 sm:pt-14">
      <div className="mb-7 text-center">
        <LogoMark
          className="mx-auto h-20 w-20 drop-shadow-sm"
          title="RM — Roli Makeover & Beauty Salon"
        />
        <p className="mt-4 text-xs font-medium uppercase tracking-[0.22em] text-champagne-600">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl text-ink">{title}</h1>
        <p className="mx-auto mt-2.5 max-w-sm text-sm leading-relaxed text-ink-soft">{subtitle}</p>
      </div>

      <div className="glass-strong p-6 sm:p-7">{children}</div>

      {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
    </div>
  );
}
