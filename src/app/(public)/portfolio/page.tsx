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

  const usedCategoryIds = [
    ...new Set(items.map((i) => i.category_id).filter((id): id is string => Boolean(id))),
  ];
  const categories = usedCategoryIds.map((id) => ({
    id,
    name: categoryNames.get(id) ?? 'Category',
  }));

  return (
    <div className="mx-auto max-w-6xl px-4 pb-10 pt-10 sm:px-6">
      <SectionHeading
        eyebrow="Our work"
        title="Portfolio & gallery"
        description="Real work uploaded by the salon team. Filter by category and select any image to view it full size."
      />

      <PortfolioGrid images={items} categories={categories} />
    </div>
  );
}
