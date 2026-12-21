'use client';

import { useState } from 'react';
import { StarRating } from '@/components/star-rating';
import { ChevronLeftIcon, ChevronRightIcon, CloseIcon } from '@/components/icons';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/utils';

export interface ReviewPhoto {
  id: string;
  url: string;
}

export interface ReviewViewModel {
  id: string;
  displayName: string;
  rating: number;
  feedback: string;
  serviceName: string | null;
  createdAt: string;
  featured: boolean;
  photos: ReviewPhoto[];
}

/** Public review card. Approved reviews may show photo attachments in a lightbox. */
export function ReviewCard({ review }: { review: ReviewViewModel }) {
  const [lightbox, setLightbox] = useState<number | null>(null);

  return (
    <article
      className={cn(
        'glass flex h-full flex-col p-5',
        review.featured && 'border-champagne-300/80 bg-champagne-100/40',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium text-ink">{review.displayName}</p>
          <p className="mt-0.5 text-xs text-ink-faint">{formatDate(review.createdAt)}</p>
        </div>
        <StarRating value={review.rating} size={16} />
      </div>

      {review.serviceName && (
        <p className="mt-3 text-xs font-medium uppercase tracking-wider text-champagne-600">
          {review.serviceName}
        </p>
      )}

      <p className="mt-2 flex-1 whitespace-pre-line text-sm leading-relaxed text-ink-soft">
        {review.feedback}
      </p>

      {review.photos.length > 0 && (
        <div className="mt-4 flex gap-2">
          {review.photos.map((photo, i) => (
            <button
              key={photo.id}
              type="button"
              onClick={() => setLightbox(i)}
              className="h-16 w-16 overflow-hidden rounded-lg border border-white/80 transition hover:shadow-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-500"
              aria-label={`View review photo ${i + 1}`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={photo.url} alt="" loading="lazy" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {lightbox !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Review photo"
          className="fixed inset-0 z-[95] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) setLightbox(null);
          }}
        >
          <button
            type="button"
            onClick={() => setLightbox(null)}
            aria-label="Close photo"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white hover:bg-white/30"
          >
            <CloseIcon />
          </button>
          {review.photos.length > 1 && (
            <>
              <button
                type="button"
                aria-label="Previous photo"
                onClick={() =>
                  setLightbox((i) => (i! - 1 + review.photos.length) % review.photos.length)
                }
                className="absolute left-4 rounded-full bg-white/15 p-3 text-white hover:bg-white/30"
              >
                <ChevronLeftIcon />
              </button>
              <button
                type="button"
                aria-label="Next photo"
                onClick={() => setLightbox((i) => (i! + 1) % review.photos.length)}
                className="absolute right-4 rounded-full bg-white/15 p-3 text-white hover:bg-white/30"
              >
                <ChevronRightIcon />
              </button>
            </>
          )}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={review.photos[lightbox].url}
            alt="Review attachment"
            className="max-h-[85vh] max-w-4xl rounded-xl object-contain"
          />
        </div>
      )}
    </article>
  );
}
