import {
  getActivePortfolio as getPortfolioRows,
  getActiveServices as getServiceRows,
  getApprovedReviews,
  getPortfolioCategories,
  getServiceCategories as getCategoryRows,
  getReviewPhotoUrls,
  getSiteSettings,
  type PortfolioImageRow,
  type ReviewRow,
  type ServiceCategoryRow,
  type ServiceRow,
} from '@/lib/data';
import type { ReviewViewModel } from '@/components/review-card';

/**
 * Page-level data helpers that reshape raw rows into view models
 * (keeps server pages tidy and is the seam our tests hook into).
 */

export { getSiteSettings, getCategoryRows as getServiceCategories };

export async function getActiveServices(): Promise<ServiceRow[]> {
  return getServiceRows();
}

export async function getActivePortfolio(): Promise<PortfolioImageRow[]> {
  return getPortfolioRows();
}

export async function getActiveReviewsViewModel(limit = 50): Promise<ReviewViewModel[]> {
  const reviews = await getApprovedReviews(limit);
  return Promise.all(reviews.map(toViewModel));
}

async function toViewModel(review: ReviewRow): Promise<ReviewViewModel> {
  const photos = await getReviewPhotoUrls(review);
  return {
    id: review.id,
    displayName: review.display_name,
    rating: review.rating,
    feedback: review.feedback,
    serviceName: review.service_name,
    createdAt: review.created_at,
    featured: review.is_featured,
    photos: photos.map((p, i) => ({ id: `${review.id}-${i}`, url: p.url })),
  };
}

export interface ServiceWithCategory extends ServiceRow {
  categoryName: string | null;
}

export async function getServicesWithCategories(): Promise<{
  services: ServiceWithCategory[];
  categories: ServiceCategoryRow[];
}> {
  const [categories, services] = await Promise.all([getCategoryRows(), getServiceRows()]);
  const names = new Map(categories.map((c) => [c.id, c.name]));
  return {
    categories,
    services: services.map((s) => ({
      ...s,
      categoryName: names.get(s.category_id ?? '') ?? null,
    })),
  };
}

export interface PortfolioItem extends PortfolioImageRow {
  categoryName: string | null;
}

export async function getPortfolioWithCategories(): Promise<{
  items: PortfolioItem[];
  categoryNames: Map<string, string>;
}> {
  const [portfolioCategories, images] = await Promise.all([
    getPortfolioCategories(),
    getPortfolioRows(),
  ]);
  const names = new Map(portfolioCategories.map((c) => [c.id, c.name]));
  return {
    items: images.map((img) => ({
      ...img,
      categoryName: names.get(img.category_id ?? '') ?? null,
    })),
    categoryNames: names,
  };
}
