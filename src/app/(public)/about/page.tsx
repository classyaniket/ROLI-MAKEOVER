import type { Metadata } from 'next';
import { getSiteSettings, storagePublicUrl } from '@/lib/data';
import { formatHours } from '@/lib/format';
import { phoneToTelHref } from '@/lib/phone';
import { ContactBand } from '@/components/contact-band';
import { Reveal } from '@/components/reveal';
import { ImageIcon } from '@/components/icons';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'About & Contact',
  description: 'About Roli Makeover & Beauty Salon — address, hours and contact details.',
};

export default async function AboutPage() {
  const { settings } = await getSiteSettings();
  const hours = formatHours(settings.opening_time, settings.closing_time);
  const portrait = settings.artist_image_path ? storagePublicUrl(settings.artist_image_path) : '';

  return (
    <div className="mx-auto max-w-6xl px-4 pb-6 pt-10 sm:px-6">
      <Reveal className="grid items-center gap-10 lg:grid-cols-[1fr_1.3fr]">
        {/* Portrait — replaceable from the dashboard; placeholder until set */}
        <div className="glass relative mx-auto aspect-[4/5] w-full max-w-sm overflow-hidden p-4">
          {portrait ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={portrait}
              alt={
                settings.artist_name ? `${settings.artist_name}, artist` : 'Salon artist portrait'
              }
              className="h-full w-full rounded-xl object-cover"
            />
          ) : (
            <div className="flex h-full w-full flex-col items-center justify-center rounded-xl bg-gradient-to-br from-blush-100 via-ivory to-champagne-100 text-center">
              <ImageIcon className="h-10 w-10 text-champagne-500" />
              <p className="mt-3 max-w-[16rem] px-4 text-xs leading-relaxed text-ink-faint">
                Artist portrait will appear here once uploaded from the dashboard.
              </p>
            </div>
          )}
          {settings.artist_name && (
            <p className="mt-3 text-center font-serif text-lg text-ink">{settings.artist_name}</p>
          )}
        </div>

        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
            About us
          </p>
          <h1 className="mt-3 font-serif text-3xl text-ink sm:text-4xl">
            {settings.intro_heading}
          </h1>
          <div className="mt-5 space-y-4 text-base leading-relaxed text-ink-soft">
            <p>{settings.intro_text}</p>
            {settings.artist_bio && <p>{settings.artist_bio}</p>}
          </div>

          <dl className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="glass p-4">
              <dt className="label !mb-1">Address</dt>
              <dd className="text-sm leading-relaxed text-ink-soft">{settings.address}</dd>
              {settings.google_maps_url && (
                <a
                  href={settings.google_maps_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2 inline-block text-sm font-medium text-champagne-600 underline-offset-2 hover:underline"
                >
                  View on Google Maps ↗
                </a>
              )}
            </div>
            <div className="glass p-4">
              <dt className="label !mb-1">Phone</dt>
              <dd className="text-sm text-ink-soft">
                {settings.contact_phone ? (
                  <a href={phoneToTelHref(settings.contact_phone)} className="hover:text-ink">
                    {settings.contact_phone}
                  </a>
                ) : (
                  '—'
                )}
              </dd>
              <dt className="label mb-1 mt-4">Hours</dt>
              <dd className="text-sm text-ink-soft">{hours.text ?? 'To be updated'}</dd>
            </div>
          </dl>
        </div>
      </Reveal>

      <ContactBand settings={settings} />
    </div>
  );
}
