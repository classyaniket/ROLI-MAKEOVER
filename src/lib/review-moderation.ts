/**
 * Website review moderation state machine.
 * Reviews always start 'pending' and are only public when 'approved'.
 */

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'hidden';

export const REVIEW_STATUSES: ReviewStatus[] = ['pending', 'approved', 'rejected', 'hidden'];

const TRANSITIONS: Record<ReviewStatus, ReviewStatus[]> = {
  pending: ['approved', 'rejected', 'hidden'],
  approved: ['hidden', 'rejected', 'pending'],
  rejected: ['pending', 'approved'],
  hidden: ['approved', 'pending', 'rejected'],
};

/** Whether an admin may move a review from `from` to `to` (no-op allowed). */
export function canTransitionReview(from: string, to: string): boolean {
  if (from === to) return true;
  if (!REVIEW_STATUSES.includes(from as ReviewStatus)) return false;
  if (!REVIEW_STATUSES.includes(to as ReviewStatus)) return false;
  return TRANSITIONS[from as ReviewStatus].includes(to as ReviewStatus);
}

export function isReviewStatus(value: unknown): value is ReviewStatus {
  return typeof value === 'string' && REVIEW_STATUSES.includes(value as ReviewStatus);
}
