import type { Metadata } from 'next';
import { SettingsPanel } from '@/components/admin/settings-panel';

export const metadata: Metadata = { title: 'Settings' };

export default function AdminPage() {
  return <SettingsPanel />;
}
