import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Terms',
  description: 'Terms of use for the Roli Makeover & Beauty Salon website.',
};

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-12 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">
        Website use
      </p>
      <h1 className="mt-3 font-serif text-3xl text-ink">Terms</h1>
      <p className="mt-2 text-sm text-ink-faint">Last updated: 21 December 2026</p>

      <div className="glass mt-8 space-y-6 p-6 text-sm leading-relaxed text-ink-soft sm:p-8">
        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Booking requests</h2>
          <p>
            Sending a form on this website creates a <strong>request only</strong>. It is not a
            confirmed booking. Confirmations, availability and final prices are always arranged
            directly with the salon. There is no online payment on this site.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Services & prices</h2>
          <p>
            Services, prices and durations shown on the site are published and maintained by the
            salon and may change. The price recorded with your request is the price displayed at the
            time you submitted it; the salon will confirm the final amount with you.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">WhatsApp</h2>
          <p>
            When you continue to WhatsApp, your device opens a chat with the message already
            written. Nothing is sent until you tap Send in WhatsApp.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Reviews</h2>
          <p>
            Reviews are moderated. Please only write about your genuine experience; commercial or
            abusive content may be rejected or hidden. Your display name and review may be shown
            publicly once approved.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Content & links</h2>
          <p>
            The site may link to third-party services such as Instagram, Google Maps and WhatsApp.
            Their use is governed by their own terms. Site content belongs to Roli Makeover & Beauty
            Salon unless stated otherwise.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Contact</h2>
          <p>Questions about these terms? Reach us using the contact details on the About page.</p>
        </section>
      </div>
    </div>
  );
}
