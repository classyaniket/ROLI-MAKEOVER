import type { Metadata } from 'next';
import { ServicesPanel } from '@/components/admin/services-panel';

export const metadata: Metadata = { title: 'Services' };

export default function AdminPage() {
  return <ServicesPanel />;
}
