import Link from 'next/link';
import {
  getActivePortfolio,
  getActiveReviewsViewModel,
  getActiveServices,
  getServiceCategories,
  getSiteSettings,
} from '@/lib/page-data';
import { Hero } from '@/components/hero';
import { Reveal } from '@/components/reveal';
import { SectionHeading } from '@/components/section-heading';
import { ServiceCard } from '@/components/service-card';
import { EmptyState } from '@/components/empty-state';
import { ReviewCard } from '@/components/review-card';
import { PortfolioPreview } from '@/components/portfolio-preview';
import { ContactBand } from '@/components/contact-band';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const [{ settings }, categories, services, portfolio, reviews] = await Promise.all([
    getSiteSettings(),
    getServiceCategories(),
    getActiveServices(),
    getActivePortfolio(),
    getActiveReviewsViewModel(3),
  ]);

  const previewServices = services.slice(0, 6);
  const categoryNames = new Map(categories.map((c) => [c.id, c.name]));

  return (
    <>
      <Hero
        businessName={settings.business_name}
        artistName={settings.artist_name}
        artistRole={settings.artist_role}
        artistExperience={settings.artist_experience}
        locationLine={settings.location_line}
        heroImagePath={settings.hero_image_path}
        portraitPath={settings.artist_image_path}
        portraitPosition={settings.artist_image_position}
        portraitZoom={settings.artist_image_zoom}
      />

      {/* Intro / about preview */}
      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="intro-heading">
        <Reveal className="mx-auto max-w-3xl text-center">
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
            About us
          </p>
          <h2 id="intro-heading" className="mt-3 font-serif text-2xl text-ink sm:text-3xl">
            {settings.intro_heading}
          </h2>
          <p className="mt-5 text-base leading-relaxed text-ink-soft">{settings.intro_text}</p>
          <Link href="/about" className="btn-secondary mt-7">
            Learn more
          </Link>
        </Reveal>
      </section>

      {/* Services preview — only admin-created records appear here */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="services-heading">
        <SectionHeading
          id="services-heading"
          eyebrow="What we offer"
          title="Our services"
          description="Browse the latest services added by the salon."
          action={services.length > 0 ? { href: '/services', label: 'All services' } : undefined}
        />
        {previewServices.length === 0 ? (
          <EmptyState
            title="Services coming soon"
            hint="The salon is preparing its service list. Check back shortly — everything shown here is managed by the team."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {previewServices.map((service, i) => (
              <Reveal key={service.id} delay={i * 60} className="h-full">
                <ServiceCard
                  service={service}
                  categoryName={categoryNames.get(service.category_id ?? '')}
                />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      {/* Portfolio preview — only admin-uploaded images appear here */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="portfolio-heading">
        <SectionHeading
          id="portfolio-heading"
          eyebrow="Our work"
          title="Portfolio"
          action={portfolio.length > 0 ? { href: '/portfolio', label: 'View gallery' } : undefined}
        />
        <PortfolioPreview images={portfolio.slice(0, 4)} />
      </section>

      {/* Reviews preview — approved reviews only */}
      <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6" aria-labelledby="reviews-heading">
        <SectionHeading
          id="reviews-heading"
          eyebrow="Kind words"
          title="What our customers say"
          action={reviews.length > 0 ? { href: '/reviews', label: 'All reviews' } : undefined}
        />
        {reviews.length === 0 ? (
          <EmptyState
            title="No reviews yet"
            hint="Approved customer reviews will appear here. Tried our services? Share your experience on the reviews page."
          />
        ) : (
          <div className="grid gap-4 md:grid-cols-3">
            {reviews.map((review, i) => (
              <Reveal key={review.id} delay={i * 70} className="h-full">
                <ReviewCard review={review} />
              </Reveal>
            ))}
          </div>
        )}
      </section>

      <ContactBand settings={settings} />
    </>
  );
}
