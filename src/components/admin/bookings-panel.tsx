'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-client';
import { formatDate } from '@/lib/format';
import {
  ConfirmDialog,
  FeedbackBar,
  PanelSection,
  StatusBadge,
  AdminEmpty,
  type Feedback,
} from '@/components/admin/ui';

interface Booking {
  id: string;
  customer_name: string;
  customer_phone: string;
  service_name_snapshot: string;
  price_display_snapshot: string;
  preferred_at: string | null;
  message: string | null;
  status: string;
  created_at: string;
}

const STATUSES = ['new', 'contacted', 'accepted', 'declined', 'completed'] as const;

/** Booking/enquiry request inbox: full customer details + internal statuses. */
export function BookingsPanel() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [filter, setFilter] = useState<string>('all');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pendingDelete, setPendingDelete] = useState<Booking | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminApi<{ bookings: Booking[] }>('/api/admin/bookings')
      .then((data) => setBookings(data.bookings))
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const setStatus = async (booking: Booking, status: string) => {
    setFeedback(null);
    try {
      await adminApi(`/api/admin/bookings/${booking.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ status }),
      });
      setBookings((rows) => rows.map((b) => (b.id === booking.id ? { ...b, status } : b)));
      setFeedback({
        kind: 'success',
        text: `Marked as “${status}”. Customers are not auto-notified.`,
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    }
  };

  const deleteBooking = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await adminApi(`/api/admin/bookings/${pendingDelete.id}`, { method: 'DELETE' });
      setBookings((rows) => rows.filter((b) => b.id !== pendingDelete.id));
      setFeedback({ kind: 'success', text: 'Request deleted.' });
      setPendingDelete(null);
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const visible = bookings.filter((b) => filter === 'all' || b.status === filter);

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Booking requests</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Every submission is a request until you confirm it with the customer. Statuses are
          internal — no automatic messages are sent.
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection
        title="Inbox"
        description={`${visible.length} request${visible.length === 1 ? '' : 's'} shown`}
        action={
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter by status">
            {['all', ...STATUSES].map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setFilter(status)}
                aria-pressed={filter === status}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                  filter === status
                    ? 'bg-white text-ink shadow-soft'
                    : 'text-ink-soft hover:bg-white/60'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        }
      >
        {loading ? (
          <p className="text-sm text-ink-faint">Loading requests…</p>
        ) : visible.length === 0 ? (
          <AdminEmpty text="No booking requests match this filter." />
        ) : (
          <ul className="space-y-4">
            {visible.map((booking) => (
              <li
                key={booking.id}
                className="rounded-xl border border-white/70 bg-white/55 p-4 sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-medium text-ink">{booking.customer_name}</p>
                      <a
                        href={`tel:${booking.customer_phone.replace(/\D/g, '')}`}
                        className="text-sm text-champagne-600 hover:underline"
                      >
                        {booking.customer_phone}
                      </a>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="mt-1.5 text-sm text-ink-soft">
                      <span className="font-medium text-ink">{booking.service_name_snapshot}</span>
                      {' · '}
                      {booking.price_display_snapshot}
                      {booking.preferred_at && <> · Preferred: {booking.preferred_at}</>}
                    </p>
                    {booking.message && (
                      <p className="mt-2 rounded-lg bg-white/70 p-3 text-sm text-ink-soft">
                        “{booking.message}”
                      </p>
                    )}
                    <p className="mt-2 text-xs text-ink-faint">{formatDate(booking.created_at)}</p>
                  </div>

                  <div className="flex shrink-0 flex-col gap-2">
                    <label className="sr-only" htmlFor={`status-${booking.id}`}>
                      Status for request from {booking.customer_name}
                    </label>
                    <select
                      id={`status-${booking.id}`}
                      className="input !w-auto !py-2 text-sm"
                      value={booking.status}
                      onChange={(e) => setStatus(booking, e.target.value)}
                    >
                      {STATUSES.map((status) => (
                        <option key={status} value={status}>
                          {status}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(booking)}
                      className="text-xs text-ink-faint underline-offset-2 hover:text-rose-500 hover:underline"
                    >
                      Delete request
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </PanelSection>

      <ConfirmDialog
        open={pendingDelete !== null}
        title="Delete this request?"
        message={`This permanently removes ${pendingDelete?.customer_name}'s booking request. This cannot be undone.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={deleteBooking}
        busy={busy}
      />
    </div>
  );
}
