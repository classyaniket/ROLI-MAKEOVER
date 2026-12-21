import { describe, expect, it } from 'vitest';
import { canTransitionReview, isReviewStatus } from '@/lib/review-moderation';

/**
 * Review moderation rules: every submission starts pending and becomes
 * public only through an explicit approval action.
 */
describe('review moderation transitions', () => {
  it('allows approving, rejecting or hiding a pending review', () => {
    expect(canTransitionReview('pending', 'approved')).toBe(true);
    expect(canTransitionReview('pending', 'rejected')).toBe(true);
    expect(canTransitionReview('pending', 'hidden')).toBe(true);
  });

  it('allows un-hiding and re-moderating', () => {
    expect(canTransitionReview('hidden', 'approved')).toBe(true);
    expect(canTransitionReview('approved', 'hidden')).toBe(true);
    expect(canTransitionReview('rejected', 'approved')).toBe(true);
  });

  it('treats same-status changes as no-ops', () => {
    expect(canTransitionReview('pending', 'pending')).toBe(true);
    expect(canTransitionReview('approved', 'approved')).toBe(true);
  });

  it('rejects unknown statuses', () => {
    expect(canTransitionReview('pending', 'published')).toBe(false);
    expect(canTransitionReview('banana', 'approved')).toBe(false);
  });
});

describe('isReviewStatus', () => {
  it('accepts only the four valid statuses', () => {
    expect(isReviewStatus('pending')).toBe(true);
    expect(isReviewStatus('approved')).toBe(true);
    expect(isReviewStatus('rejected')).toBe(true);
    expect(isReviewStatus('hidden')).toBe(true);
    expect(isReviewStatus('live')).toBe(false);
  });
});
