interface LogoMarkProps {
  className?: string;
  /** Accessible name; pass "" only when decorative (surrounded by text). */
  title?: string;
}

/**
 * Original "RM" monogram for Roli Makeover & Beauty Salon.
 * Interlocked R + M letterforms in polished champagne gold with a subtle
 * light-reflection sweep, inside a fine gold ring. Vector = transparent by
 * default, crisp at any size, and used for header/hero/footer branding.
 * Replaceable at any time via Admin → Media → Logo (logo_path setting).
 */
export function LogoMark({
  className,
  title = 'RM — Roli Makeover & Beauty Salon',
}: LogoMarkProps) {
  return (
    <svg viewBox="0 0 64 64" className={className} role="img" aria-label={title} focusable="false">
      <defs>
        <linearGradient id="rmGold" x1="8%" y1="4%" x2="92%" y2="96%">
          <stop offset="0%" stopColor="#f7e9c6" />
          <stop offset="30%" stopColor="#dcc48f" />
          <stop offset="52%" stopColor="#c3a26a" />
          <stop offset="74%" stopColor="#ecdcb0" />
          <stop offset="100%" stopColor="#a98751" />
        </linearGradient>
        <linearGradient id="rmShine" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.6" />
          <stop offset="40%" stopColor="#ffffff" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* Double gold ring */}
      <circle cx="32" cy="32" r="30.2" fill="#fdfaf6" stroke="url(#rmGold)" strokeWidth="1.7" />
      <circle
        cx="32"
        cy="32"
        r="26.6"
        fill="none"
        stroke="url(#rmGold)"
        strokeWidth="0.7"
        opacity="0.75"
      />

      {/* Interlocked monogram */}
      <text
        x="33"
        y="42"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
        fontWeight="600"
        fontSize="27"
        letterSpacing="-3.5"
        fill="url(#rmGold)"
      >
        RM
      </text>
      {/* Soft top-light reflection over the letterforms */}
      <text
        x="33"
        y="42"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
        fontWeight="600"
        fontSize="27"
        letterSpacing="-3.5"
        fill="url(#rmShine)"
        aria-hidden="true"
      >
        RM
      </text>
    </svg>
  );
}
