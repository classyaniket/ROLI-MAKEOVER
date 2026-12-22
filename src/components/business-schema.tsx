import { phoneToTelHref } from '@/lib/phone';
import { SALON_ADDRESS, type Settings } from '@/lib/settings';
import { getSiteUrl } from '@/lib/env';

/**
 * Local-business structured data. Only verified facts: no coordinates, prices
 * or opening time, because the salon has not supplied them.
 */
export function BusinessSchema({ settings }: { settings: Settings }) {
  const url = getSiteUrl();
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BeautySalon',
    '@id': `${url}/#salon`,
    name: settings.business_name,
    url,
    image: `${url}/apple-touch-icon.png`,
    logo: `${url}/rm-logo.svg`,
    telephone: settings.contact_phone
      ? phoneToTelHref(settings.contact_phone).replace('tel:', '')
      : undefined,
    address: { '@type': 'PostalAddress', ...SALON_ADDRESS },
    hasMap: settings.google_maps_url || undefined,
    sameAs: [settings.instagram_1, settings.instagram_2].filter(Boolean),
  };
  return (
    <script
      type="application/ld+json"
      // "<" is escaped so an admin-edited setting can never close the tag.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, '\\u003c') }}
    />
  );
}
