import type { Metadata } from 'next';
import { getServicesWithCategories } from '@/lib/page-data';
import { ServiceCard } from '@/components/service-card';
import { EmptyState } from '@/components/empty-state';
import { Reveal } from '@/components/reveal';
import { SectionHeading } from '@/components/section-heading';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Services',
  description: 'Browse the services offered at Roli Makeover & Beauty Salon.',
};

export default async function ServicesPage() {
  const { categories, services } = await getServicesWithCategories();

  // Group active services by category (services without a category go last).
  const grouped = new Map<string, typeof services>();
  for (const service of services) {
    const key = service.category_id ?? '';
    if (!grouped.has(key)) grouped.set(key, []);
    grouped.get(key)!.push(service);
  }

  const orderedCategoryIds = [
    ...categories.map((c) => c.id),
    ...[...grouped.keys()].filter((id) => !categories.some((c) => c.id === id)),
  ];

  const hasAny = services.length > 0;

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <SectionHeading
        eyebrow="What we offer"
        title="Services & pricing"
        description="Every service below is published by the salon. Where a price is shown it is recorded with your booking request; otherwise contact the salon for details. Service images are illustrative visuals, not photographs of specific client work."
      />

      {!hasAny ? (
        <EmptyState
          title="No services published yet"
          hint="The salon team is still adding its service list. Please check back soon — or send a general enquiry from the Book Now button."
        />
      ) : (
        <div className="space-y-14">
          {orderedCategoryIds.map((categoryId, groupIndex) => {
            const items = grouped.get(categoryId) ?? [];
            if (items.length === 0) return null;
            const category = categories.find((c) => c.id === categoryId);
            return (
              <section key={categoryId || 'uncategorized'} aria-labelledby={`cat-${groupIndex}`}>
                <Reveal>
                  <h2
                    id={`cat-${groupIndex}`}
                    className="mb-5 border-b border-white/70 pb-3 font-serif text-xl text-ink"
                  >
                    {category?.name ?? 'All services'}
                  </h2>
                </Reveal>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {items.map((service, i) => (
                    <Reveal key={service.id} delay={i * 50} className="h-full">
                      <ServiceCard service={service} />
                    </Reveal>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
