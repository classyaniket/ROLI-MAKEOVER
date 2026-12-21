'use client';

import Link from 'next/link';
import { storagePublicUrl, type PortfolioImageRow } from '@/lib/data';
import { EmptyState } from '@/components/empty-state';
import { ImageIcon } from '@/components/icons';
import { Reveal } from '@/components/reveal';

/** Home-page portfolio strip (first N admin-uploaded images). */
export function PortfolioPreview({ images }: { images: PortfolioImageRow[] }) {
  if (images.length === 0) {
    return (
      <EmptyState
        icon={<ImageIcon width={24} height={24} />}
        title="Portfolio coming soon"
        hint="Photos of real work will appear here once uploaded by the salon team."
      />
    );
  }

  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-4">
        {images.map((image, i) => {
          const src = storagePublicUrl(image.image_path);
          if (!src) return null;
          return (
            <li key={image.id}>
              <Reveal delay={i * 60}>
                <div className="aspect-square overflow-hidden rounded-2xl border border-white/70 bg-white/50 shadow-soft">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={image.caption || 'Portfolio work'}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
                  />
                </div>
              </Reveal>
            </li>
          );
        })}
      </ul>
      <div className="mt-6 text-center">
        <Link href="/portfolio" className="btn-secondary">
          View full gallery
        </Link>
      </div>
    </div>
  );
}
