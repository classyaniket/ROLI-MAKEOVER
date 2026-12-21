import type { Metadata } from 'next';
import { getPortfolioWithCategories } from '@/lib/page-data';
import { PortfolioGrid } from '@/components/portfolio-grid';
import { SectionHeading } from '@/components/section-heading';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Portfolio',
  description: 'Portfolio gallery of work from Roli Makeover & Beauty Salon.',
};

export default async function PortfolioPage() {
  const { items, categoryNames } = await getPortfolioWithCategories();

  const usedCategories = [
    ...new Set(items.map((i) => i.category_id).filter((id): id is string => Boolean(id))),
  ];

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <SectionHeading
        eyebrow="Our work"
        title="Portfolio & gallery"
        description="Real work uploaded by the salon team. Select any image to view it full size."
      />

      {usedCategories.length > 0 && (
        <div className="mb-6 flex flex-wrap gap-2" aria-label="Gallery categories">
          {[...usedCategories].map((id) => (
            <span key={id} className="glass-pill px-4 py-1.5 text-xs font-medium text-ink-soft">
              {categoryNames.get(id) ?? 'Category'}
            </span>
          ))}
        </div>
      )}

      <PortfolioGrid images={items} />
    </div>
  );
}
