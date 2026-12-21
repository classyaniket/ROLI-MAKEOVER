import type { Metadata } from 'next';
import { OverviewPanel } from '@/components/admin/overview-panel';

export const metadata: Metadata = { title: 'Overview' };

export default function AdminOverviewPage() {
  return <OverviewPanel />;
}
