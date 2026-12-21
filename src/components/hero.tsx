'use client';

import { useEffect, useRef, useState } from 'react';
import { useBooking } from '@/components/booking/booking-provider';
import { storagePublicUrl } from '@/lib/data';

interface HeroProps {
  businessName: string;
  headline: string;
  tagline: string;
  ctaLabel: string;
  heroImagePath: string;
}

/**
 * Home hero: replaceable image, gentle scroll parallax (disabled for
 * prefers-reduced-motion), glass headline card and the primary CTA.
 */
export function Hero({ businessName, headline, tagline, ctaLabel, heroImagePath }: HeroProps) {
  const { openBooking } = useBooking();
  const imageRef = useRef<HTMLDivElement>(null);
  const [imageFailed, setImageFailed] = useState(false);

  const stored = heroImagePath ? storagePublicUrl(heroImagePath) : '';
  const src = stored || '/assets/hero-placeholder.jpg';

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        if (!imageRef.current) return;
        const y = window.scrollY;
        if (y < 800) {
          imageRef.current.style.transform = `translate3d(0, ${y * 0.18}px, 0) scale(1.06)`;
        }
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section className="relative mx-auto mt-4 max-w-6xl px-4 sm:px-6" aria-label="Welcome">
      <div className="relative min-h-[440px] overflow-hidden rounded-3xl border border-white/70 shadow-glass-lg sm:min-h-[540px]">
        <div ref={imageRef} className="absolute inset-0" style={{ transform: 'scale(1.06)' }}>
          {!imageFailed && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={src}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setImageFailed(true)}
              fetchPriority="high"
            />
          )}
          {imageFailed && (
            <div className="h-full w-full bg-gradient-to-br from-blush-100 via-ivory to-champagne-100" />
          )}
        </div>

        <div className="absolute inset-0 bg-gradient-to-r from-ivory/85 via-ivory/45 to-transparent" />

        <div className="relative flex min-h-[440px] items-center p-6 sm:min-h-[540px] sm:p-10 lg:p-14">
          <div className="glass-strong max-w-xl p-6 sm:p-8">
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
              {businessName}
            </p>
            <h1 className="mt-3 font-serif text-3xl leading-tight text-ink sm:text-4xl lg:text-5xl">
              {headline}
            </h1>
            <p className="mt-4 text-base leading-relaxed text-ink-soft sm:text-lg">{tagline}</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="btn-primary" onClick={() => openBooking()}>
                {ctaLabel || 'Book Now'}
              </button>
              <a href="/services" className="btn-secondary">
                Explore services
              </a>
            </div>
            <p className="mt-5 text-xs text-ink-faint">
              Booking requests are confirmed by the salon — no instant confirmations, no online
              payment.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
