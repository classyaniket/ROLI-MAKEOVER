import Link from 'next/link';
import { getSiteSettings, storagePublicUrl } from '@/lib/data';
import { formatHours } from '@/lib/format';
import { phoneToTelHref } from '@/lib/phone';
import { InstagramIcon, MapPinIcon, PhoneIcon, ClockIcon } from '@/components/icons';

/** Public footer with contact/location, socials, quick links and a discreet Admin link. */
export async function SiteFooter() {
  const { settings } = await getSiteSettings();
  const hours = formatHours(settings.opening_time, settings.closing_time);
  const instagrams = [
    { url: settings.instagram_1, label: 'Instagram 1' },
    { url: settings.instagram_2, label: 'Instagram 2' },
  ].filter((i) => i.url);

  const logo = settings.logo_path ? storagePublicUrl(settings.logo_path) : '';

  return (
    <footer className="relative z-10 mt-20 px-4 pb-10">
      <div className="glass mx-auto max-w-6xl px-6 py-10 sm:px-10">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1.2fr]">
          {/* Brand */}
          <div>
            <div className="flex items-center gap-3">
              {logo ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={logo} alt="" className="h-10 w-10 rounded-full object-cover" />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-blush-200 to-champagne-200 font-serif text-lg text-champagne-700"
                >
                  {settings.business_name.charAt(0) || 'R'}
                </span>
              )}
              <p className="font-serif text-lg text-ink">{settings.business_name}</p>
            </div>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-ink-soft">
              {settings.tagline}
            </p>
            <div className="mt-5 flex gap-3">
              {instagrams.map((ig) => (
                <a
                  key={ig.url}
                  href={ig.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-full border border-white/80 bg-white/60 p-2.5 text-ink-soft transition hover:bg-white hover:text-blush-500"
                  aria-label={ig.label}
                >
                  <InstagramIcon />
                </a>
              ))}
            </div>
          </div>

          {/* Quick links */}
          <nav aria-label="Footer" className="text-sm">
            <p className="label">Explore</p>
            <ul className="space-y-2.5 text-ink-soft">
              {[
                { href: '/services', label: 'Services' },
                { href: '/portfolio', label: 'Portfolio' },
                { href: '/reviews', label: 'Reviews' },
                { href: '/about', label: 'About & Contact' },
                { href: '/privacy', label: 'Privacy Policy' },
                { href: '/terms', label: 'Terms' },
              ].map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="transition-colors hover:text-ink">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Contact */}
          <div className="text-sm text-ink-soft">
            <p className="label">Visit us</p>
            <ul className="space-y-3">
              {settings.contact_phone && (
                <li className="flex items-start gap-2.5">
                  <PhoneIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" />
                  <a
                    href={phoneToTelHref(settings.contact_phone)}
                    className="transition-colors hover:text-ink"
                  >
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              <li className="flex items-start gap-2.5">
                <MapPinIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" />
                <span>
                  {settings.address}
                  {settings.google_maps_url && (
                    <>
                      {' '}
                      <a
                        href={settings.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-champagne-600 underline-offset-2 hover:underline"
                      >
                        View on map
                      </a>
                    </>
                  )}
                </span>
              </li>
              {hours.text && (
                <li className="flex items-start gap-2.5">
                  <ClockIcon className="mt-0.5 h-4 w-4 shrink-0 text-champagne-600" />
                  <span>{hours.text}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col items-start justify-between gap-3 border-t border-white/70 pt-6 text-xs text-ink-faint sm:flex-row sm:items-center">
          <p>
            © {new Date().getFullYear()} {settings.business_name}. All rights reserved.
          </p>
          <div className="flex items-center gap-4">
            <Link href="/privacy" className="transition-colors hover:text-ink-soft">
              Privacy
            </Link>
            <Link href="/terms" className="transition-colors hover:text-ink-soft">
              Terms
            </Link>
            {/* Discreet admin access — never a prominent public nav item. */}
            <Link href="/admin/login" className="transition-colors hover:text-ink-soft">
              Admin
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
