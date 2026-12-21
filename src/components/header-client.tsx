'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { cn } from '@/lib/utils';
import { CloseIcon, MenuIcon } from '@/components/icons';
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
 * Sticky/floating glass navigation. Mobile-first: compact pill on small
 * screens, expanded row on desktop, slide-down glass panel for the menu.
 */
export function HeaderClient({ businessName, logoPath, ctaLabel }: HeaderClientProps) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [signedInPhone, setSignedInPhone] = useState<string | null>(null);
  const { openBooking } = useBooking();

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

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
  }, []);

  const initials = businessName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase() ?? '')
    .join('');

  return (
    <header className="sticky top-0 z-50 px-3 pt-3 sm:px-4 sm:pt-4">
      <div className="glass-pill mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-2.5 sm:px-5">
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

        <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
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
            className="btn-primary hidden py-2.5 sm:inline-flex"
          >
            {ctaLabel || 'Book Now'}
          </button>

          <button
            type="button"
            className="rounded-full p-2 text-ink transition-colors hover:bg-white/70 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? 'Close menu' : 'Open menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
        </div>
      </div>

      {menuOpen && (
        <div id="mobile-menu" className="glass mx-auto mt-2 max-w-6xl p-3 md:hidden">
          <nav aria-label="Mobile" className="flex flex-col gap-1">
            {LINKS.map((link) => {
              const active = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'rounded-xl px-4 py-3 text-sm transition-colors',
                    active
                      ? 'bg-blush-100 text-ink'
                      : 'text-ink-soft hover:bg-white/70 hover:text-ink',
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <Link
              href={signedInPhone ? '/account/bookings' : '/auth/sign-in'}
              className="rounded-xl px-4 py-3 text-sm text-ink-soft transition-colors hover:bg-white/70 hover:text-ink"
            >
              {signedInPhone ? 'My bookings' : 'Sign in'}
            </Link>
            <button type="button" onClick={() => openBooking()} className="btn-primary mt-1 w-full">
              {ctaLabel || 'Book Now'}
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
