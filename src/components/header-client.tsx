'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useBooking } from '@/components/booking/booking-provider';
import { LogoMark } from '@/components/logo-mark';
import { CloseIcon, MenuIcon } from '@/components/icons';
import type { NavLink } from '@/lib/navigation';

interface HeaderClientProps {
  logoPath?: string;
  businessName: string;
  links: NavLink[];
  ctaLabel: string;
  userEmail?: string;
}

/**
 * Desktop navigation + mobile menu toggle. The Instagram-style bottom icon bar
 * is the primary mobile navigation (see bottom-nav.tsx); this menu stays as a
 * secondary sheet with the full link set for keyboard/screen-reader users.
 */
export function HeaderClient({
  logoPath,
  businessName,
  links,
  ctaLabel,
  userEmail,
}: HeaderClientProps) {
  const pathname = usePathname();
  const { openBooking } = useBooking();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  const isActive = (href: string) => {
    if (href.includes('#')) return false;
    return href === '/' ? pathname === '/' : pathname.startsWith(href);
  };

  return (
    <nav className="flex items-center justify-between gap-3" aria-label="Main">
      <Link href="/" className="flex items-center gap-2.5">
        {logoPath ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoPath}
            alt={`${businessName} logo`}
            className="h-10 w-10 rounded-full border border-champagne-200 object-cover"
          />
        ) : (
          <LogoMark className="h-10 w-10 shrink-0" title={`${businessName} logo`} />
        )}
        <span className="font-serif text-base font-medium tracking-wide text-ink">
          {businessName}
        </span>
      </Link>

      <div className="hidden items-center gap-1 lg:flex">
        {links.map((link) => (
          <Link
            key={link.id}
            href={link.href}
            aria-current={isActive(link.href) ? 'page' : undefined}
            className={`rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              isActive(link.href)
                ? 'bg-champagne-100 text-champagne-700'
                : 'text-ink-soft hover:bg-blush-50 hover:text-ink'
            }`}
          >
            {link.label}
          </Link>
        ))}
      </div>

      <div className="flex items-center gap-2">
        <Link
          href={userEmail ? '/account/bookings' : '/auth/login'}
          className="hidden rounded-full px-3 py-2 text-sm font-medium text-ink-soft transition-colors hover:bg-blush-50 hover:text-ink sm:block"
        >
          {userEmail ? 'My bookings' : 'Login'}
        </Link>
        <button
          type="button"
          onClick={() => openBooking()}
          className="btn-primary px-4 py-2 text-sm sm:px-5"
        >
          {ctaLabel}
        </button>
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="btn-ghost h-10 w-10 rounded-full p-0 lg:hidden"
          aria-expanded={open}
          aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        >
          {open ? <CloseIcon className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div className="absolute left-0 right-0 top-full mt-2 rounded-2xl border border-white/70 bg-white/95 p-2 shadow-glass backdrop-blur-xl lg:hidden">
          {links.map((link) => (
            <Link
              key={link.id}
              href={link.href}
              aria-current={isActive(link.href) ? 'page' : undefined}
              className={`block rounded-xl px-4 py-3 text-sm font-medium transition-colors ${
                isActive(link.href)
                  ? 'bg-champagne-50 text-champagne-700'
                  : 'text-ink-soft hover:bg-blush-50 hover:text-ink'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </div>
      )}
    </nav>
  );
}
