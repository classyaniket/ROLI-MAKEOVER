import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site-footer';
import { BusinessSchema } from '@/components/business-schema';
import { BottomNav } from '@/components/bottom-nav';
import { getSiteSettings } from '@/lib/data';

/** Public site shell: sticky glass header + footer + mobile bottom icon bar. */
export const dynamic = 'force-dynamic';

export default async function PublicLayout({ children }: { children: React.ReactNode }) {
  const { settings } = await getSiteSettings();

  return (
    <div className="flex min-h-screen flex-col pb-[76px] lg:pb-0">
      <BusinessSchema settings={settings} />
      <SiteHeader />
      <div className="flex-1">{children}</div>
      <SiteFooter />
      <BottomNav />
    </div>
  );
}
