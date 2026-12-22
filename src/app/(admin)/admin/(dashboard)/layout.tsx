import { redirect } from 'next/navigation';

// Admin gating must run on every request — never a build-time snapshot.
export const dynamic = 'force-dynamic';
import { requireAdmin } from '@/lib/auth/admin';
import { AdminShell } from '@/components/admin/admin-shell';
import { DeniedScreen, NotConfiguredScreen } from '@/components/admin/access-screens';

/**
 * THE admin gate for every dashboard page (defence in depth: each admin API
 * endpoint calls requireAdmin() again — the URL being hidden is never security).
 */
export default async function AdminDashboardLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();

  if (admin.ok) {
    return <AdminShell email={admin.email}>{children}</AdminShell>;
  }

  switch (admin.error) {
    case 'unauthenticated':
      redirect('/admin/login');
    // eslint-disable-next-line no-fallthrough
    case 'forbidden':
      return <DeniedScreen />;
    case 'not_configured':
    case 'service_unavailable':
    default:
      return <NotConfiguredScreen />;
  }
}
