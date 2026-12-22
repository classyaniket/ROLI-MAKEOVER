'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { HomeIcon, ImageIcon, SparkleIcon, StarIcon, UserIcon } from '@/components/icons';

const ITEMS = [
  { href: '/', label: 'Home', Icon: HomeIcon, exact: true },
  { href: '/services', label: 'Services', Icon: SparkleIcon },
  { href: '/portfolio', label: 'Portfolio', Icon: ImageIcon },
  { href: '/reviews', label: 'Reviews', Icon: StarIcon },
  { href: '/account/bookings', label: 'Account', Icon: UserIcon },
];

/**
 * Instagram-style floating bottom icon bar for small/medium screens.
 * Replaces the old hamburger menu: every main section is one tap away,
 * the active tab is highlighted, and modals (z-90+) still sit above it.
 */
export function BottomNav({ showPortfolio = true }: { showPortfolio?: boolean }) {
  const pathname = usePathname();
  const items = ITEMS.filter((item) => showPortfolio || item.href !== '/portfolio');

  return (
    <nav
      aria-label="Quick navigation"
      className="fixed inset-x-0 bottom-0 z-40 pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <div className="glass mx-3 mb-3 flex max-w-lg items-stretch justify-between gap-0.5 rounded-full px-2 py-1.5 shadow-glass-lg sm:mx-auto">
        {items.map(({ href, label, Icon, exact }) => {
          const active = exact ? pathname === href : pathname.startsWith(href);
          return (
            <Link
              key={href}
              href={href}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-1 flex-col items-center gap-0.5 rounded-full px-1 py-1.5 transition-colors duration-200',
                active
                  ? 'bg-white/80 text-champagne-600 shadow-soft'
                  : 'text-ink-soft hover:text-ink',
              )}
            >
              <Icon width={21} height={21} />
              <span className="text-[10px] font-medium tracking-wide">{label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
