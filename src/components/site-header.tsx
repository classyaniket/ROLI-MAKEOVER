import { getSiteSettings, storagePublicUrl } from '@/lib/data';
import { HeaderClient } from './header-client';

/**
 * Server wrapper: loads public brand settings and hands them to the client
 * header (mobile menu, active states, session awareness).
 */
export async function SiteHeader() {
  const { settings } = await getSiteSettings();

  return (
    <HeaderClient
      businessName={settings.business_name}
      logoPath={settings.logo_path ? storagePublicUrl(settings.logo_path) : ''}
      ctaLabel={settings.cta_label}
    />
  );
}
