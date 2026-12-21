import type { Metadata } from 'next';
import { PortfolioPanel } from '@/components/admin/portfolio-panel';

export const metadata: Metadata = { title: 'Portfolio' };

export default function AdminPage() {
  return <PortfolioPanel />;
}
