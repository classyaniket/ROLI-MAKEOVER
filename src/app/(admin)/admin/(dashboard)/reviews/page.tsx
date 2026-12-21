import type { Metadata } from 'next';
import { ReviewsPanel } from '@/components/admin/reviews-panel';

export const metadata: Metadata = { title: 'Reviews' };

export default function AdminPage() {
  return <ReviewsPanel />;
}
