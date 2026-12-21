'use client';

import { useCallback, useEffect, useState } from 'react';
import { adminApi } from '@/lib/admin-client';
import { formatDate } from '@/lib/format';
import { canTransitionReview, type ReviewStatus } from '@/lib/review-moderation';
import { StarRating } from '@/components/star-rating';
import {
  ConfirmDialog,
  FeedbackBar,
  PanelSection,
  StatusBadge,
  AdminEmpty,
  type Feedback,
} from '@/components/admin/ui';

interface ReviewPhoto {
  id: string;
  image_path: string;
  url: string | null;
}

interface Review {
  id: string;
  display_name: string;
  rating: number;
  feedback: string;
  service_name: string | null;
  status: ReviewStatus;
  is_featured: boolean;
  created_at: string;
  review_photos?: ReviewPhoto[];
}

const FILTERS = ['all', 'pending', 'approved', 'rejected', 'hidden'] as const;

/** Review moderation: approve / reject / hide / feature / delete. */
export function ReviewsPanel() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [filter, setFilter] = useState<string>('pending');
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<Feedback>(null);
  const [pendingDelete, setPendingDelete] = useState<Review | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    adminApi<{ reviews: Review[] }>('/api/admin/reviews')
      .then((data) => setReviews(data.reviews))
      .catch((err: Error) => setFeedback({ kind: 'error', text: err.message }))
      .finally(() => setLoading(false));
  }, []);

  useEffect(load, [load]);

  const moderate = async (
    review: Review,
    patch: { status?: ReviewStatus; is_featured?: boolean },
  ) => {
    setFeedback(null);
    const target = patch.status;
    if (target && !canTransitionReview(review.status, target)) {
      setFeedback({ kind: 'error', text: `Cannot move from “${review.status}” to “${target}”.` });
      return;
    }
    try {
      await adminApi(`/api/admin/reviews/${review.id}`, {
        method: 'PATCH',
        body: JSON.stringify(patch),
      });
      setReviews((rows) =>
        rows.map((r) =>
          r.id === review.id
            ? {
                ...r,
                ...patch,
                ...(target && target !== review.status ? { status: target } : {}),
              }
            : r,
        ),
      );
      setFeedback({
        kind: 'success',
        text: patch.status
          ? `Review is now “${patch.status}”.`
          : patch.is_featured
            ? 'Featured flag updated.'
            : 'Review updated.',
      });
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    }
  };

  const deleteReview = async () => {
    if (!pendingDelete) return;
    setBusy(true);
    try {
      await adminApi(`/api/admin/reviews/${pendingDelete.id}`, { method: 'DELETE' });
      setReviews((rows) => rows.filter((r) => r.id !== pendingDelete.id));
      setFeedback({ kind: 'success', text: 'Review and its photos deleted.' });
      setPendingDelete(null);
    } catch (err) {
      setFeedback({ kind: 'error', text: (err as Error).message });
    } finally {
      setBusy(false);
    }
  };

  const visible = reviews.filter((r) => filter === 'all' || r.status === filter);
  const pendingCount = reviews.filter((r) => r.status === 'pending').length;

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-serif text-3xl text-ink">Reviews</h1>
        <p className="mt-1 text-sm text-ink-soft">
          New submissions stay private until approved.{' '}
          {pendingCount > 0 && `${pendingCount} awaiting moderation.`}
        </p>
      </div>

      <FeedbackBar feedback={feedback} onDismiss={() => setFeedback(null)} />

      <PanelSection
        title="Moderation queue"
        action={
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter reviews">
            {FILTERS.map((status) => (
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
          <p className="text-sm text-ink-faint">Loading reviews…</p>
        ) : visible.length === 0 ? (
          <AdminEmpty text={`No ${filter === 'all' ? '' : filter} reviews.`} />
        ) : (
          <ul className="space-y-4">
            {visible.map((review) => (
              <li
                key={review.id}
                className={`rounded-xl border p-4 sm:p-5 ${
                  review.status === 'pending'
                    ? 'border-champagne-300/70 bg-champagne-100/40'
                    : 'border-white/70 bg-white/55'
                }`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <p className="font-medium text-ink">{review.display_name}</p>
                      <StarRating value={review.rating} size={14} />
                      <StatusBadge status={review.status} />
                      {review.is_featured && (
                        <span className="rounded-full bg-blush-100 px-2.5 py-1 text-xs font-medium text-blush-600">
                          featured
                        </span>
                      )}
                    </div>
                    {review.service_name && (
                      <p className="mt-1 text-xs font-medium uppercase tracking-wider text-champagne-600">
                        {review.service_name}
                      </p>
                    )}
                    <p className="mt-2 max-w-2xl whitespace-pre-line text-sm leading-relaxed text-ink-soft">
                      {review.feedback}
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      {(review.review_photos ?? [])
                        .filter((photo) => photo.url)
                        .map((photo) => (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={photo.id}
                            src={photo.url!}
                            alt=""
                            className="h-14 w-14 rounded-lg border border-white/80 object-cover"
                            onError={(e) => {
                              (e.currentTarget as HTMLImageElement).style.display = 'none';
                            }}
                          />
                        ))}
                    </div>
                    <p className="mt-2 text-xs text-ink-faint">{formatDate(review.created_at)}</p>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {review.status !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => moderate(review, { status: 'approved' })}
                        className="rounded-full bg-emerald-500 px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-emerald-600"
                      >
                        Approve
                      </button>
                    )}
                    {review.status !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => moderate(review, { status: 'rejected' })}
                        className="rounded-full bg-rose-50 px-3.5 py-1.5 text-xs font-medium text-rose-600 transition hover:bg-rose-100"
                      >
                        Reject
                      </button>
                    )}
                    {review.status !== 'hidden' && (
                      <button
                        type="button"
                        onClick={() => moderate(review, { status: 'hidden' })}
                        className="rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-medium text-slate-600 transition hover:bg-slate-200"
                      >
                        Hide
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => moderate(review, { is_featured: !review.is_featured })}
                      className="rounded-full border border-champagne-300 px-3.5 py-1.5 text-xs font-medium text-champagne-700 transition hover:bg-champagne-100"
                    >
                      {review.is_featured ? 'Unfeature' : 'Feature'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setPendingDelete(review)}
                      className="rounded-full px-3.5 py-1.5 text-xs font-medium text-ink-faint transition hover:text-rose-500"
                    >
                      Delete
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
        title="Delete this review?"
        message={`“${pendingDelete?.feedback.slice(0, 80)}…” and its photos will be permanently removed.`}
        onCancel={() => setPendingDelete(null)}
        onConfirm={deleteReview}
        busy={busy}
      />
    </div>
  );
}
