'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { LogoMark } from '@/components/logo-mark';
import { SignOutButton } from '@/components/sign-out-button';
import { CloseIcon, MenuIcon } from '@/components/icons';

const SECTIONS = [
  { href: '/admin', label: 'Overview', exact: true },
  { href: '/admin/bookings', label: 'Bookings' },
  { href: '/admin/reviews', label: 'Reviews' },
  { href: '/admin/services', label: 'Services' },
  { href: '/admin/portfolio', label: 'Portfolio' },
  { href: '/admin/media', label: 'Media' },
  { href: '/admin/settings', label: 'Settings' },
  { href: '/admin/audit', label: 'Audit log' },
  { href: '/admin/errors', label: 'Error log' },
];

/** Dashboard chrome: glass sidebar + top bar (mobile: slide-down menu). */
export function AdminShell({ children, email }: { children: ReactNode; email: string }) {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);

  const nav = (
    <nav aria-label="Admin sections" className="flex flex-col gap-1">
      {SECTIONS.map((section) => {
        const active = section.exact
          ? pathname === section.href
          : pathname.startsWith(section.href);
        return (
          <Link
            key={section.href}
            href={section.href}
            aria-current={active ? 'page' : undefined}
            onClick={() => setMenuOpen(false)}
            className={cn(
              'rounded-xl px-4 py-2.5 text-sm transition-colors',
              active
                ? 'bg-white/85 font-medium text-ink shadow-soft'
                : 'text-ink-soft hover:bg-white/60 hover:text-ink',
            )}
          >
            {section.label}
          </Link>
        );
      })}
    </nav>
  );

  return (
    <div className="mx-auto flex min-h-screen max-w-7xl gap-6 px-3 py-4 sm:px-5">
      {/* Desktop sidebar */}
      <aside className="glass sticky top-4 hidden h-fit w-56 shrink-0 p-4 lg:block">
        <div className="mb-3 flex items-center gap-2.5 px-2">
          <LogoMark className="h-11 w-11 shrink-0" />
          <p className="font-serif text-base text-maroon">Dashboard</p>
        </div>
        {nav}
        <div className="mt-4 border-t border-white/70 pt-4">
          <Link href="/" className="btn-ghost w-full justify-start !px-3">
            ← View website
          </Link>
        </div>
      </aside>

      <div className="min-w-0 flex-1">
        {/* Mobile top bar */}
        <div className="glass mb-4 flex items-center justify-between gap-3 px-4 py-3 lg:hidden">
          <button
            type="button"
            className="rounded-lg p-1.5 text-ink"
            aria-expanded={menuOpen}
            aria-controls="admin-mobile-nav"
            aria-label={menuOpen ? 'Close admin menu' : 'Open admin menu'}
            onClick={() => setMenuOpen((v) => !v)}
          >
            {menuOpen ? <CloseIcon /> : <MenuIcon />}
          </button>
          <span className="flex items-center gap-2 font-serif text-sm text-ink">
            <LogoMark className="h-8 w-8" title="" />
            Admin dashboard
          </span>
          <Link href="/" className="text-xs text-ink-soft underline-offset-2 hover:underline">
            Site
          </Link>
        </div>
        {menuOpen && (
          <div id="admin-mobile-nav" className="glass mb-4 p-3 lg:hidden">
            {nav}
          </div>
        )}

        {/* Desktop top bar */}
        <div className="mb-5 hidden items-center justify-end gap-3 lg:flex">
          <span className="glass-pill px-4 py-2 text-xs text-ink-soft">
            Signed in · {email || 'admin'}
          </span>
          <SignOutButton className="btn-ghost !py-2" />
        </div>

        <main className="pb-10">{children}</main>

        {/* Mobile sign-out */}
        <div className="flex justify-end lg:hidden">
          <SignOutButton className="btn-ghost !py-2 text-xs" />
        </div>
      </div>
    </div>
  );
}
