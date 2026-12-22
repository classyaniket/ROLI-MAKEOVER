'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { storagePublicUrl } from '@/lib/data';
import { LogoMark } from '@/components/logo-mark';
import { MapPinIcon } from '@/components/icons';

interface HeroProps {
  businessName: string;
  artistName: string;
  artistRole: string;
  artistExperience: string;
  locationLine: string;
  heroImagePath: string;
  portraitPath: string;
  portraitPosition: string;
  portraitZoom: string;
}

const POSITION_RE = /^\d{1,3}(\.\d+)?% \d{1,3}(\.\d+)?%$/;

function safePosition(value: string): string {
  return POSITION_RE.test(value.trim()) ? value.trim() : '50% 20%';
}

function safeZoom(value: string): number {
  const n = Number.parseFloat(value);
  if (!Number.isFinite(n)) return 1;
  return Math.min(1.6, Math.max(1, n));
}

/**
 * First screen: the artist's identity and experience at a glance —
 * a very large "10+ Years of Experience", "Roli Rathour", role line,
 * salon branding, location, and the two primary actions — with the
 * owner portrait (admin-uploaded) integrated in an arch frame beside it.
 */
export function Hero({
  businessName,
  artistName,
  artistRole,
  artistExperience,
  locationLine,
  heroImagePath,
  portraitPath,
  portraitPosition,
  portraitZoom,
}: HeroProps) {
  const imageRef = useRef<HTMLDivElement>(null);
  const [bgFailed, setBgFailed] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  const bgSrc = heroImagePath ? storagePublicUrl(heroImagePath) : '';
  const portraitSrc = portraitPath ? storagePublicUrl(portraitPath) : '';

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
          imageRef.current.style.transform = `translate3d(0, ${y * 0.16}px, 0) scale(1.06)`;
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
      <div className="relative min-h-[520px] overflow-hidden rounded-3xl border border-white/70 shadow-glass-lg sm:min-h-[560px]">
        {/* Ambient background */}
        <div ref={imageRef} className="absolute inset-0" style={{ transform: 'scale(1.06)' }}>
          {!bgFailed && (bgSrc || '/assets/hero-placeholder.jpg') && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={bgSrc || '/assets/hero-placeholder.jpg'}
              alt=""
              className="h-full w-full object-cover"
              onError={() => setBgFailed(true)}
              fetchPriority="high"
            />
          )}
          {bgFailed && (
            <div className="h-full w-full bg-gradient-to-br from-blush-100 via-ivory to-champagne-100" />
          )}
        </div>
        <div className="absolute inset-0 bg-gradient-to-r from-ivory/90 via-ivory/55 to-ivory/20" />

        {/* Content */}
        <div className="relative grid min-h-[520px] items-center gap-8 p-6 sm:min-h-[560px] sm:p-10 lg:grid-cols-[1.15fr_0.85fr] lg:p-14">
          {/* Identity column */}
          <div className="glass-strong p-6 sm:p-8">
            <div className="flex items-center gap-3">
              <LogoMark className="h-10 w-10 shrink-0" title="" />
              <p className="text-xs font-medium uppercase tracking-[0.18em] text-champagne-600">
                {businessName}
              </p>
            </div>

            <h1 className="mt-5 font-serif text-4xl leading-tight text-ink sm:text-5xl">
              {artistName}
            </h1>
            <p className="mt-2 text-sm font-medium uppercase tracking-[0.14em] text-ink-soft sm:text-base">
              {artistRole}
            </p>

            {/* Very large experience block */}
            <div className="mt-6 flex items-end gap-4 border-t border-white/70 pt-6">
              <p
                className="bg-gradient-to-br from-champagne-400 via-champagne-500 to-champagne-700 bg-clip-text font-serif text-6xl leading-none text-transparent sm:text-7xl"
                aria-label={`${artistExperience} years of experience`}
              >
                {artistExperience}
              </p>
              <p className="pb-1 font-serif text-lg leading-tight text-ink sm:text-xl">
                Years of
                <br />
                Experience
              </p>
            </div>

            {locationLine && (
              <p className="mt-5 flex items-start gap-2 text-sm text-ink-soft">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" />
                {locationLine}
              </p>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/services" className="btn-primary">
                Explore Services
              </Link>
              <Link href="/about#contact-heading" className="btn-secondary">
                Contact
              </Link>
            </div>
          </div>

          {/* Portrait column — arch frame beside the experience block */}
          <div className="relative mx-auto w-full max-w-[300px] lg:max-w-[340px]">
            <div className="relative aspect-[3/4] overflow-hidden rounded-t-full border-[6px] border-white/80 bg-gradient-to-br from-blush-100 via-ivory to-champagne-100 shadow-glass-lg">
              {portraitSrc && !portraitFailed ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={portraitSrc}
                  alt={`${artistName}, ${artistRole}`}
                  className="h-full w-full object-cover"
                  style={{
                    objectPosition: safePosition(portraitPosition),
                    transform: `scale(${safeZoom(portraitZoom)})`,
                  }}
                  onError={() => setPortraitFailed(true)}
                />
              ) : (
                /* Polished placeholder — never a fake AI portrait of the artist */
                <div
                  aria-hidden="true"
                  className="flex h-full w-full flex-col items-center justify-center gap-3 bg-[radial-gradient(circle_at_50%_35%,rgba(247,221,229,0.65),rgba(253,250,246,0.9))]"
                >
                  <LogoMark className="h-24 w-24 opacity-90" title="" />
                  <p className="px-6 text-center font-serif text-sm tracking-wide text-champagne-700">
                    {artistName}
                  </p>
                </div>
              )}
            </div>

            {/* Floating role badge */}
            <div className="glass absolute -bottom-4 left-1/2 w-[85%] -translate-x-1/2 px-4 py-3 text-center">
              <p className="font-serif text-sm text-ink sm:text-base">{artistName}</p>
              <p className="mt-0.5 text-[11px] uppercase tracking-[0.14em] text-champagne-600">
                {artistRole}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
