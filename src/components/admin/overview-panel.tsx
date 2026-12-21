'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-client';
import { FeedbackBar, PanelSection, type Feedback } from '@/components/admin/ui';

interface OverviewCounts {
  services: number;
  categories: number;
  portfolio: number;
  reviewsPending: number;
  bookingsNew: number;
  bookingsTotal: number;
}

interface RecentBooking {
  id: string;
  status: string;
}

/** Dashboard overview: key counts and a jump-off point for daily tasks. */
export function OverviewPanel() {
  const [counts, setCounts] = useState<OverviewCounts | null>(null);
  const [recent, setRecent] = useState<RecentBooking[]>([]);
  const [feedback, setFeedback] = useState<Feedback>(null);

  useEffect(() => {
    adminApi<{ counts: OverviewCounts; recentBookings: RecentBooking[] }>('/api/admin/overview')
      .then((data) => {
        setCounts(data.counts);
        setRecent(data.recentBookings ?? []);
      })
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }));
  }, []);

  const cards = [
    {
      label: 'New bookings',
      value: counts?.bookingsNew,
      href: '/admin/bookings',
      tint: 'from-blush-100 to-blush-200',
    },
    {
      label: 'Pending reviews',
      value: counts?.reviewsPending,
      href: '/admin/reviews',
      tint: 'from-champagne-100 to-champagne-200',
    },
    {
      label: 'Services',
      value: counts?.services,
      href: '/admin/services',
      tint: 'from-blush-50 to-champagne-100',
    },
    {
      label: 'Portfolio images',
      value: counts?.portfolio,
      href: '/admin/portfolio',
      tint: 'from-champagne-50 to-blush-100',
    },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Overview</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Manage content, bookings and reviews for your site.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((card) => (
          <Link
            key={card.label}
            href={card.href}
            className={`glass bg-gradient-to-br ${card.tint} p-5 transition hover:shadow-glass`}
          >
            <p className="text-xs font-medium uppercase tracking-wider text-ink-soft">
              {card.label}
            </p>
            <p className="mt-2 font-serif text-3xl text-ink">
              {counts === null ? '…' : (card.value ?? 0)}
            </p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <PanelSection
          title="Quick actions"
          description="Common tasks — everything is editable at any time."
        >
          <div className="flex flex-wrap gap-3">
            <Link href="/admin/bookings" className="btn-primary !py-2.5">
              Review bookings
            </Link>
            <Link href="/admin/services" className="btn-secondary !py-2.5">
              Add a service
            </Link>
            <Link href="/admin/media" className="btn-secondary !py-2.5">
              Replace hero image
            </Link>
            <Link href="/admin/settings" className="btn-secondary !py-2.5">
              Edit contact details
            </Link>
          </div>
        </PanelSection>

        <PanelSection
          title="Latest requests"
          description={`Total booking requests: ${counts?.bookingsTotal ?? '…'}`}
        >
          {recent.length === 0 ? (
            <p className="text-sm text-ink-faint">No booking requests yet.</p>
          ) : (
            <ul className="space-y-2 text-sm text-ink-soft">
              {recent.map((b) => (
                <li
                  key={b.id}
                  className="flex items-center justify-between rounded-lg bg-white/50 px-3 py-2"
                >
                  <span className="font-mono text-xs">{b.id.slice(0, 8)}…</span>
                  <span>{b.status}</span>
                </li>
              ))}
            </ul>
          )}
        </PanelSection>
      </div>
    </div>
  );
}
