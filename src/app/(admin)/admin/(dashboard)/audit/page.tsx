import type { Metadata } from 'next';
import { AuditPanel } from '@/components/admin/audit-panel';

export const metadata: Metadata = { title: 'Audit log' };

export default function AdminPage() {
  return <AuditPanel />;
}
