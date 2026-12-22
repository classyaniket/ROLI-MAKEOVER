/**
 * Shared public navigation model. The header shows Home / About / Services /
 * Portfolio (only when genuine content exists) / Contact; the mobile bottom bar
 * is the primary mobile navigation and includes Reviews + Account.
 */
export interface NavLink {
  id: string;
  label: string;
  href: string;
}

/** Full public link set, filtered per surface. */
export const PUBLIC_NAV_LINKS: NavLink[] = [
  { id: 'home', label: 'Home', href: '/' },
  { id: 'about', label: 'About', href: '/about' },
  { id: 'services', label: 'Services', href: '/services' },
  { id: 'portfolio', label: 'Portfolio', href: '/portfolio' },
  { id: 'reviews', label: 'Reviews', href: '/reviews' },
  { id: 'contact', label: 'Contact', href: '/about#contact-heading' },
];

/** Header order per brand guidelines: Home, About/Artist, Services, Portfolio, Contact. */
export const HEADER_LINK_IDS = ['home', 'about', 'services', 'portfolio', 'contact'];
