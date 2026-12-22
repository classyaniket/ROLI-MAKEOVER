import type { Metadata, Viewport } from 'next';
import '@fontsource-variable/inter';
import '@fontsource/playfair-display/400.css';
import '@fontsource/playfair-display/500.css';
import '@fontsource/playfair-display/600.css';
import '@fontsource/playfair-display/700.css';
import './globals.css';

import { AmbientBackground } from '@/components/ambient-background';
import { ErrorReporter } from '@/components/error-reporter';
import { BookingProvider } from '@/components/booking/booking-provider';
import { getSiteSettings } from '@/lib/data';

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
  title: {
    default: 'Roli Makeover & Beauty Salon',
    template: '%s · Roli Makeover & Beauty Salon',
  },
  description:
    'Roli Makeover & Beauty Salon — 23, Vijant Thapar Main Road, Shital Vihar, Khora Colony, Ghaziabad, Uttar Pradesh 201020. Browse services and send a booking request.',
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '48x48' },
      { url: '/rm-logo.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-touch-icon.png',
  },
};

export const viewport: Viewport = {
  themeColor: '#fdfaf6',
  width: 'device-width',
  initialScale: 1,
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { settings } = await getSiteSettings();

  return (
    <html lang="en">
      <body className="relative min-h-screen overflow-x-hidden">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-white focus:px-5 focus:py-2.5 focus:text-sm focus:shadow-glass"
        >
          Skip to content
        </a>
        <AmbientBackground />
        <ErrorReporter />
        <BookingProvider
          contactPhone={settings.contact_phone}
          businessName={settings.business_name}
        >
          {children}
        </BookingProvider>
      </body>
    </html>
  );
}
