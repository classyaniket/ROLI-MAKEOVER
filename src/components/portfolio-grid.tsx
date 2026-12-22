'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { storagePublicUrl, type PortfolioImageRow } from '@/lib/data';
import { CloseIcon, ChevronLeftIcon, ChevronRightIcon, ImageIcon } from '@/components/icons';
import { EmptyState } from '@/components/empty-state';
import { cn } from '@/lib/utils';

interface PortfolioCategoryOption {
  id: string;
  name: string;
}

interface PortfolioGridProps {
  images: PortfolioImageRow[];
  /** Categories used by the current images — rendered as filter chips. */
  categories?: PortfolioCategoryOption[];
}

/**
 * Responsive portfolio grid with category filter chips and an accessible
 * lightbox (keyboard: Esc / arrow keys; motion-safe).
 */
export function PortfolioGrid({ images, categories = [] }: PortfolioGridProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [filter, setFilter] = useState<string | null>(null);
  const [failed, setFailed] = useState<Record<string, boolean>>({});

  const presentCategoryIds = useMemo(
    () => new Set(images.map((img) => img.category_id).filter((id): id is string => Boolean(id))),
    [images],
  );
  const filterable = categories.filter((c) => presentCategoryIds.has(c.id));
  const visible = filter ? images.filter((img) => img.category_id === filter) : images;

  const close = useCallback(() => setActiveIndex(null), []);
  const prev = useCallback(
    () => setActiveIndex((i) => (i === null ? null : (i - 1 + visible.length) % visible.length)),
    [visible.length],
  );
  const next = useCallback(
    () => setActiveIndex((i) => (i === null ? null : (i + 1) % visible.length)),
    [visible.length],
  );

  useEffect(() => {
    if (activeIndex === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowLeft') prev();
      if (e.key === 'ArrowRight') next();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [activeIndex, close, prev, next]);

  if (images.length === 0) {
    return (
      <EmptyState
        icon={<ImageIcon width={24} height={24} />}
        title="Portfolio coming soon"
        hint="Real work from the salon will appear here once it is uploaded from the dashboard."
      />
    );
  }

  const active = activeIndex !== null ? visible[activeIndex] : null;

  return (
    <>
      {filterable.length > 0 && (
        <div
          className="mb-6 flex flex-wrap gap-2"
          role="group"
          aria-label="Filter portfolio by category"
        >
          <button
            type="button"
            onClick={() => setFilter(null)}
            aria-pressed={filter === null}
            className={cn(
              'rounded-full px-4 py-1.5 text-xs font-medium transition',
              filter === null
                ? 'bg-white text-ink shadow-soft'
                : 'glass-pill text-ink-soft hover:bg-white/70',
            )}
          >
            All
          </button>
          {filterable.map((category) => (
            <button
              key={category.id}
              type="button"
              onClick={() => setFilter((f) => (f === category.id ? null : category.id))}
              aria-pressed={filter === category.id}
              className={cn(
                'rounded-full px-4 py-1.5 text-xs font-medium transition',
                filter === category.id
                  ? 'bg-white text-ink shadow-soft'
                  : 'glass-pill text-ink-soft hover:bg-white/70',
              )}
            >
              {category.name}
            </button>
          ))}
        </div>
      )}

      {visible.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-champagne-300 bg-white/40 px-4 py-10 text-center text-sm text-ink-faint">
          No photos in this category yet.
        </p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
          {visible.map((image) => {
            const src = storagePublicUrl(image.image_path);
            if (!src || failed[image.id]) return null;
            return (
              <li key={image.id}>
                <button
                  type="button"
                  className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-white/70 bg-white/50 shadow-soft transition hover:shadow-glass focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-champagne-500"
                  onClick={() => setActiveIndex(visible.findIndex((v) => v.id === image.id))}
                  aria-label={`View portfolio image${image.caption ? `: ${image.caption}` : ''}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={image.caption || 'Portfolio work'}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                    onError={() => setFailed((f) => ({ ...f, [image.id]: true }))}
                  />
                  {image.caption && (
                    <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/60 to-transparent p-3 text-left text-xs text-white opacity-0 transition-opacity group-hover:opacity-100">
                      {image.caption}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {active && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-ink/70 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label="Portfolio image viewer"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) close();
          }}
        >
          <button
            type="button"
            onClick={close}
            aria-label="Close image viewer"
            className="absolute right-4 top-4 rounded-full bg-white/15 p-2.5 text-white transition hover:bg-white/30"
          >
            <CloseIcon />
          </button>

          {visible.length > 1 && (
            <>
              <button
                type="button"
                onClick={prev}
                aria-label="Previous image"
                className="absolute left-3 rounded-full bg-white/15 p-3 text-white transition hover:bg-white/30 sm:left-6"
              >
                <ChevronLeftIcon />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="Next image"
                className="absolute right-3 rounded-full bg-white/15 p-3 text-white transition hover:bg-white/30 sm:right-6"
              >
                <ChevronRightIcon />
              </button>
            </>
          )}

          <figure className="max-h-[85vh] max-w-4xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={storagePublicUrl(active.image_path)}
              alt={active.caption || 'Portfolio work'}
              className="max-h-[75vh] w-auto rounded-xl object-contain shadow-glass-lg"
            />
            {active.caption && (
              <figcaption className="mt-3 text-center text-sm text-white/85">
                {active.caption}
              </figcaption>
            )}
            <p className="mt-2 text-center text-xs text-white/60">
              {activeIndex! + 1} / {visible.length}
            </p>
          </figure>
        </div>
      )}
    </>
  );
}
