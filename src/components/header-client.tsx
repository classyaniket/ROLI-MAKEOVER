'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { getBrowserClient } from '@/lib/supabase/client';
import { useBooking } from '@/components/booking/booking-provider';

const LINKS = [
  { href: '/', label: 'Home' },
  { href: '/services', label: 'Services' },
  { href: '/portfolio', label: 'Portfolio' },
  { href: '/reviews', label: 'Reviews' },
  { href: '/about', label: 'About' },
];

interface HeaderClientProps {
  businessName: string;
  logoPath: string;
  ctaLabel: string;
}

/**
 * Sticky/floating glass header. On small screens the section links live in
 * the Instagram-style bottom icon bar (see BottomNav), so the hamburger
 * menu is gone — the header keeps brand, account link and the Book Now CTA.
 */
export function HeaderClient({ businessName, logoPath, ctaLabel }: HeaderClientProps) {
  const pathname = usePathname();
  const [signedInPhone, setSignedInPhone] = useState<string | null>(null);
  const { openBooking } = useBooking();

  useEffect(() => {
    const supabase = getBrowserClient();
    if (!supabase) return;
    supabase.auth.getSession().then(({ data }) => {
      setSignedInPhone(data.session?.user?.phone ?? null);
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSignedInPhone(session?.user?.phone ?? null);
    });
    return () => subscription.unsubscribe();
  }, [pathname]);

  const initials = businessName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="glass-pill mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:px-5">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 rounded-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-500"
          aria-label={`${businessName} — home`}
        >
          {logoPath ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={logoPath} alt="" className="h-9 w-9 rounded-full object-cover" />
          ) : (
            <span
              aria-hidden="true"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-gradient-to-br from-blush-200 to-champagne-200 font-serif text-lg text-champagne-700 shadow-soft"
            >
              {initials || 'R'}
            </span>
          )}
          <span className="truncate font-serif text-sm font-semibold leading-tight text-ink sm:text-base">
            {businessName}
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? 'page' : undefined}
                className={cn(
                  'rounded-full px-3.5 py-2 text-sm transition-colors duration-200',
                  active
                    ? 'bg-white/80 text-ink shadow-soft'
                    : 'text-ink-soft hover:bg-white/60 hover:text-ink',
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-2">
          {signedInPhone ? (
            <Link
              href="/account/bookings"
              className="hidden rounded-full px-3 py-2 text-sm text-ink-soft transition-colors hover:bg-white/60 hover:text-ink sm:block"
            >
              My bookings
            </Link>
          ) : (
            <Link
              href="/auth/sign-in"
              className="hidden rounded-full px-3 py-2 text-sm text-ink-soft transition-colors hover:bg-white/60 hover:text-ink sm:block"
            >
              Sign in
            </Link>
          )}

          <button
            type="button"
            onClick={() => openBooking()}
            className="btn-primary px-4 py-2 text-xs sm:px-6 sm:py-2.5 sm:text-sm"
          >
            {ctaLabel || 'Book Now'}
          </button>
        </div>
      </div>
    </header>
  );
}
