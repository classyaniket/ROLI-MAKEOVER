/**
 * Default site settings.
 *
 * Only facts supplied by the business are pre-filled (name, address, phone,
 * Instagram links, "Closes 10 PM"). Nothing else — no prices, services,
 * reviews, opening times, staff names or qualifications — is invented.
 * Every value is editable from the admin dashboard.
 */

/** Structured form of the salon address, for search engines (schema.org PostalAddress). */
export const SALON_ADDRESS = {
  streetAddress: '23, Vijant Thapar Main Road, Shital Vihar, Khora Colony',
  addressLocality: 'Ghaziabad',
  addressRegion: 'Uttar Pradesh',
  postalCode: '201020',
  addressCountry: 'IN',
} as const;

export const SETTINGS_DEFAULTS = {
  // Brand / home
  business_name: 'Roli Makeover & Beauty Salon',
  logo_path: '',
  headline: 'Beauty, crafted just for you',
  tagline: 'Roli Makeover & Beauty Salon — Ghaziabad',
  cta_label: 'Book Now',
  intro_heading: 'Welcome to Roli Makeover & Beauty Salon',
  intro_text:
    'Roli Makeover & Beauty Salon is a beauty salon in Ghaziabad, Uttar Pradesh. Browse our services and portfolio, read reviews from our customers, and send a booking request — the salon will confirm availability with you directly.',
  footer_note: '',

  // Imagery (replaceable from the dashboard; empty = local placeholder)
  hero_image_path: '',
  artist_image_path: '',

  // Owner / artist identity (supplied by the business)
  artist_name: 'Roli Rathour',
  artist_role: 'Makeup Artist & Beauty Professional',
  artist_experience: '10+',
  location_line: 'Shital Vihar, Khora Colony, Ghaziabad',
  artist_bio: '',

  // Portrait presentation (crop/position controls, admin-editable)
  artist_image_position: '50% 20%',
  artist_image_zoom: '1',

  // Contact & location (supplied by the business)
  contact_phone: '076785 08603',
  address:
    '23, Vijant Thapar Main Road, Shital Vihar, Khora Colony, Ghaziabad, Uttar Pradesh 201020, India',
  google_maps_url:
    'https://www.google.com/maps/search/?api=1&query=Roli%20Makeover%20%26%20Beauty%20Salon%2C%2023%2C%20Vijant%20Thapar%20Main%20Road%2C%20Shital%20Vihar%2C%20Khora%20Colony%2C%20Ghaziabad%2C%20Uttar%20Pradesh%20201020%2C%20India',
  // Not supplied — must be set by an admin from the dashboard.
  google_review_url: '',

  // WhatsApp booking destination (NOT the public display phone).
  // Empty by default: bookings are still saved; WhatsApp is offered once set.
  whatsapp_booking_number: '',

  // Hours — opening time not supplied, so it stays empty until verified.
  opening_time: '',
  closing_time: '22:00',

  // Social (supplied by the business)
  instagram_1: 'https://www.instagram.com/itz_roli1/',
  instagram_2: 'https://www.instagram.com/makeupbyroli01/',
} as const;

export type SettingKey = keyof typeof SETTINGS_DEFAULTS;
export type Settings = Record<SettingKey, string>;

export const SETTING_KEYS = Object.keys(SETTINGS_DEFAULTS) as SettingKey[];

export function getDefaultSettings(): Settings {
  return { ...SETTINGS_DEFAULTS };
}
