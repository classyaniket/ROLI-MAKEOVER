import type { Metadata } from 'next';
import { ErrorLogPanel } from '@/components/admin/error-log-panel';

export const metadata: Metadata = { title: 'Error log' };

export default function AdminErrorsPage() {
  return <ErrorLogPanel />;
}
