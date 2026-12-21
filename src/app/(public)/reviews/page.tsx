import type { Metadata } from 'next';
import {
  getActiveReviewsViewModel,
  getServicesWithCategories,
  getSiteSettings,
} from '@/lib/page-data';
import { ReviewCard } from '@/components/review-card';
import { ReviewForm } from '@/components/review-form';
import { EmptyState } from '@/components/empty-state';
import { Reveal } from '@/components/reveal';
import { SectionHeading } from '@/components/section-heading';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Reviews',
  description: 'Read customer reviews of Roli Makeover & Beauty Salon and share your own.',
};

export default async function ReviewsPage() {
  const [reviews, { services }, { settings }] = await Promise.all([
    getActiveReviewsViewModel(50),
    getServicesWithCategories(),
    getSiteSettings(),
  ]);

  const serviceNames = services.map((s) => s.name);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <SectionHeading
        eyebrow="Kind words"
        title="Customer reviews"
        description="Reviews submitted on this site are checked by the salon before they appear. Already visited us? We'd love to hear about your experience."
      />

      {/* Google reviews are a separate channel from website-submitted reviews. */}
      {settings.google_review_url && (
        <Reveal className="mb-8">
          <a
            href={settings.google_review_url}
            target="_blank"
            rel="noopener noreferrer"
            className="glass inline-flex items-center gap-3 px-5 py-3.5 text-sm font-medium text-ink transition hover:shadow-glass"
          >
            <span aria-hidden="true" className="font-serif text-lg text-champagne-500">
              G
            </span>
            Review us on Google
            <span aria-hidden="true">↗</span>
          </a>
        </Reveal>
      )}

      <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr]">
        <section aria-label="Published reviews">
          {reviews.length === 0 ? (
            <EmptyState
              title="No published reviews yet"
              hint="Approved customer reviews will appear here. Submit the first one using the form — it goes live after the salon approves it."
            />
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {reviews.map((review, i) => (
                <Reveal key={review.id} delay={i * 50} className="h-full">
                  <ReviewCard review={review} />
                </Reveal>
              ))}
            </div>
          )}
        </section>

        <Reveal>
          <ReviewForm businessName={settings.business_name} serviceNames={serviceNames} />
        </Reveal>
      </div>
    </div>
  );
}
