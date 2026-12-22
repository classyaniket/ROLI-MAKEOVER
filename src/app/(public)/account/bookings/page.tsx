import type { Metadata } from 'next';
import Link from 'next/link';
import { getServerClient } from '@/lib/supabase/server';
import { formatDate } from '@/lib/format';
import { EmptyState } from '@/components/empty-state';
import { SignOutButton } from '@/components/sign-out-button';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'My bookings',
};

const STATUS_LABELS: Record<string, string> = {
  new: 'Request received',
  contacted: 'Salon has contacted you',
  accepted: 'Accepted by the salon',
  declined: 'Declined',
  completed: 'Completed',
};

interface BookingRow {
  id: string;
  customer_name: string;
  service_name_snapshot: string;
  price_display_snapshot: string;
  preferred_at: string | null;
  status: string;
  created_at: string;
}

/**
 * Customer's OWN booking history. Authorisation is enforced by RLS
 * (user_id = auth.uid()) — one customer can never see another's requests.
 */
export default async function AccountBookingsPage() {
  const supabase = await getServerClient();

  let user: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null = null;
  if (supabase) {
    const {
      data: { user: sessionUser },
    } = await supabase.auth.getUser();
    user = sessionUser;
  }

  if (!supabase || !user) {
    return (
      <div className="mx-auto max-w-2xl px-4 pb-10 pt-14 sm:px-6">
        <h1 className="font-serif text-3xl text-ink">My bookings</h1>
        <div className="mt-6">
          <EmptyState
            title="Sign in to see your requests"
            hint="Sign in with your email and password to view the booking requests you have sent. You can also keep browsing and booking as a guest."
          />
        </div>
        <div className="mt-6 text-center">
          <Link href="/auth/login" className="btn-primary">
            Sign in
          </Link>
        </div>
      </div>
    );
  }

  const { data } = await supabase
    .from('booking_requests')
    .select(
      'id, customer_name, service_name_snapshot, price_display_snapshot, preferred_at, status, created_at',
    )
    .order('created_at', { ascending: false });

  const bookings = (data as BookingRow[]) ?? [];

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
            Signed in as {user.email ?? 'your account'}
          </p>
          <h1 className="mt-2 font-serif text-3xl text-ink">My booking requests</h1>
        </div>
        <SignOutButton />
      </div>

      <p className="mt-3 text-sm text-ink-soft">
        These are requests you have sent. The salon confirms each one directly — statuses below are
        updated by the salon team.
      </p>

      {bookings.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            title="No booking requests yet"
            hint="When you send a booking request it will appear here with its current status."
          />
          <div className="mt-6 text-center">
            <Link href="/services" className="btn-secondary">
              Browse services
            </Link>
          </div>
        </div>
      ) : (
        <ul className="mt-8 space-y-4">
          {bookings.map((booking) => (
            <li key={booking.id} className="glass p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="font-serif text-lg text-ink">{booking.service_name_snapshot}</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    {booking.price_display_snapshot}
                    {booking.preferred_at && <> · Preferred: {booking.preferred_at}</>}
                  </p>
                  <p className="mt-1 text-xs text-ink-faint">
                    Sent {formatDate(booking.created_at)}
                  </p>
                </div>
                <span className="glass-pill px-3.5 py-1.5 text-xs font-medium text-champagne-700">
                  {STATUS_LABELS[booking.status] ?? booking.status}
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
