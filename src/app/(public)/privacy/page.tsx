import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Privacy Policy',
  description: 'How Roli Makeover & Beauty Salon handles booking and review information.',
};

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-12 sm:px-6">
      <p className="text-xs font-medium uppercase tracking-[0.2em] text-champagne-600">Your data</p>
      <h1 className="mt-3 font-serif text-3xl text-ink">Privacy policy</h1>
      <p className="mt-2 text-sm text-ink-faint">Last updated: 22 December 2026</p>

      <div className="glass mt-8 space-y-6 p-6 text-sm leading-relaxed text-ink-soft sm:p-8">
        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">What we collect</h2>
          <p>
            When you send a booking request, we collect your name, phone number, the service you are
            interested in, your preferred date/time (if you share one) and any note you write. When
            you submit a review, we collect your display name, rating, written feedback, any service
            you mention, and any photos you attach.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Why we collect it</h2>
          <p>
            Booking details are used only to respond to your request and confirm availability with
            you. They are never used for automatic confirmations or payments — a booking is always
            confirmed by the salon. Review details are used to display your feedback on this website
            after the salon approves it.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Who can see it</h2>
          <p>
            Booking requests and unapproved reviews are visible only to the salon&apos;s authorised
            administrators. Your booking history is visible only to you when you sign in with your
            email account. We never publish your phone number or booking details on the public site.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Optional sign-in</h2>
          <p>
            You can browse this site and send requests without an account. Creating an email account
            (or continuing with Google) is optional and simply lets you save your details and view
            your own requests later. We never use your password — sign-in is handled securely by our
            provider.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Photos</h2>
          <p>
            Photos attached to a review stay private until the review is approved. Approved review
            photos are shown publicly with your display name.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Your choices</h2>
          <p>
            You can ask the salon to remove your booking request, review or photos at any time by
            contacting us using the phone number listed on the site.
          </p>
        </section>

        <section>
          <h2 className="mb-2 font-serif text-lg text-ink">Cookies</h2>
          <p>
            We use essential cookies only, to keep you signed in if you choose to sign in. There are
            no advertising trackers.
          </p>
        </section>
      </div>
    </div>
  );
}
