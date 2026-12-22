import { getActivePortfolio, getSiteSettings, storagePublicUrl } from '@/lib/data';
import { HEADER_LINK_IDS, PUBLIC_NAV_LINKS } from '@/lib/navigation';
import { HeaderClient } from '@/components/header-client';
import { getServerClient } from '@/lib/supabase/server';

export async function SiteHeader() {
  const [{ settings }, portfolio] = await Promise.all([getSiteSettings(), getActivePortfolio()]);

  const logo = settings.logo_path ? storagePublicUrl(settings.logo_path) : '';

  // Portfolio appears only when there is genuine published content.
  const hasPortfolio = portfolio.length > 0;
  const links = PUBLIC_NAV_LINKS.filter(
    (link) => HEADER_LINK_IDS.includes(link.id) && (link.id !== 'portfolio' || hasPortfolio),
  ).sort((a, b) => HEADER_LINK_IDS.indexOf(a.id) - HEADER_LINK_IDS.indexOf(b.id));

  const supabase = await getServerClient();
  const userEmail = supabase ? ((await supabase.auth.getUser()).data.user?.email ?? '') : '';

  return (
    <header className="glass sticky top-3 z-40 mx-auto mt-3 max-w-6xl rounded-2xl px-4 py-3 shadow-glass sm:px-6">
      <HeaderClient
        logoPath={logo}
        businessName={settings.business_name}
        links={links}
        ctaLabel={settings.cta_label}
        userEmail={userEmail}
      />
    </header>
  );
}
