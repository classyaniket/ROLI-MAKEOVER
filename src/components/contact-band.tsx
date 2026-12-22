import Link from 'next/link';
import { formatHours } from '@/lib/format';
import { phoneToTelHref } from '@/lib/phone';
import { Reveal } from '@/components/reveal';
import { ClockIcon, InstagramIcon, MapPinIcon, PhoneIcon, WhatsAppIcon } from '@/components/icons';
import type { Settings } from '@/lib/settings';
import { normalizeWhatsAppNumber } from '@/lib/whatsapp';

/**
 * Home / contact section: address, phone, hours, map, socials and the
 * Google review link (shown only when the admin has configured it).
 */
export function ContactBand({ settings }: { settings: Settings }) {
  const hours = formatHours(settings.opening_time, settings.closing_time);
  const waNumber = normalizeWhatsAppNumber(settings.whatsapp_booking_number);
  const instagrams = [settings.instagram_1, settings.instagram_2].filter(Boolean);

  return (
    <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="contact-heading">
      <Reveal className="glass overflow-hidden">
        <div className="grid gap-8 p-6 sm:p-10 md:grid-cols-2">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
              Visit us
            </p>
            <h2 id="contact-heading" className="mt-2 font-serif text-2xl text-ink sm:text-3xl">
              {settings.business_name}
            </h2>
            <p className="mt-2 text-sm font-medium uppercase tracking-[0.14em] text-champagne-600">
              {settings.artist_name}
              {settings.artist_role ? ` · ${settings.artist_role}` : ''}
            </p>

            <ul className="mt-6 space-y-4 text-sm text-ink-soft">
              <li className="flex items-start gap-3">
                <MapPinIcon className="mt-0.5 h-5 w-5 shrink-0 text-champagne-600" />
                <span>
                  {settings.address}
                  {settings.google_maps_url && (
                    <>
                      {' '}
                      <a
                        href={settings.google_maps_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-medium text-champagne-600 underline-offset-2 hover:underline"
                      >
                        Get directions
                      </a>
                    </>
                  )}
                </span>
              </li>
              {settings.contact_phone && (
                <li className="flex items-center gap-3">
                  <PhoneIcon className="h-5 w-5 shrink-0 text-champagne-600" />
                  <a href={phoneToTelHref(settings.contact_phone)} className="hover:text-ink">
                    {settings.contact_phone}
                  </a>
                </li>
              )}
              {hours.text && (
                <li className="flex items-center gap-3">
                  <ClockIcon className="h-5 w-5 shrink-0 text-champagne-600" />
                  <span>{hours.text}</span>
                </li>
              )}
            </ul>

            <div className="mt-6 flex flex-wrap gap-3">
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-secondary !border-[#25D366]/40 text-[#128C4A]"
                >
                  <WhatsAppIcon className="h-4 w-4" />
                  WhatsApp us
                </a>
              )}
              {instagrams.map((url) => {
                const handle = url
                  .replace(/^https?:\/\/(www\.)?instagram\.com\//i, '')
                  .replace(/\/$/, '')
                  .split(/[/?#]/)[0];
                return (
                  <a
                    key={url}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-secondary"
                    aria-label={`Open Instagram ${handle ? `@${handle}` : ''}`}
                  >
                    <InstagramIcon className="h-4 w-4" />
                    {handle ? `@${handle}` : 'Instagram'}
                  </a>
                );
              })}
            </div>
          </div>

          <div className="flex flex-col justify-center gap-4">
            {settings.google_review_url && (
              <a
                href={settings.google_review_url}
                target="_blank"
                rel="noopener noreferrer"
                className="glass flex items-center justify-between gap-4 p-5 transition hover:shadow-glass"
              >
                <div>
                  <p className="font-serif text-lg text-ink">Review us on Google</p>
                  <p className="mt-1 text-sm text-ink-soft">
                    Had a great visit? Share it on Google.
                  </p>
                </div>
                <span aria-hidden="true" className="text-xl text-champagne-500">
                  →
                </span>
              </a>
            )}

            <div className="glass p-5">
              <p className="font-serif text-lg text-ink">Send a booking request</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                Choose a service, share your preferred time, and we will get back to you to confirm
                availability. No online payment.
              </p>
              <Link href="/services" className="btn-primary mt-4 w-full">
                Browse services
              </Link>
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
