import type { ReactNode } from 'react';
import { LogoMark } from '@/components/logo-mark';

/** Shared branded frame for the customer and admin authentication pages. */
export function AuthShell({
  eyebrow = 'Roli Makeover & Beauty Salon',
  title,
  subtitle,
  children,
  footer,
}: {
  eyebrow?: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <main id="main" className="mx-auto w-full max-w-md px-4 pb-10 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-6 text-center">
        <LogoMark className="mx-auto h-20 w-20" />
        <p className="mt-3 text-xs font-medium uppercase tracking-[0.18em] text-champagne-700">
          {eyebrow}
        </p>
        <h1 className="mt-2 font-serif text-3xl text-maroon">{title}</h1>
        {subtitle && (
          <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-ink-soft">{subtitle}</p>
        )}
      </div>

      <div className="glass-strong border-t-2 !border-t-maroon p-5 sm:p-7">{children}</div>

      {footer && <div className="mt-6 text-center text-sm text-ink-soft">{footer}</div>}
    </main>
  );
}
