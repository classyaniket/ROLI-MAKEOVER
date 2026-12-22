interface LogoMarkProps {
  className?: string;
  /** Accessible name; pass "" only when decorative (surrounded by text). */
  title?: string;
}

/**
 * Premium "RM" monogram for Roli Makeover & Beauty Salon.
 * Intertwined champagne-gold R + M letterforms inside a double gold ring,
 * crowned with a small crest, a subtle feminine profile sweep in blush on
 * the left, a mirrored gold hair sweep on the right, and a fine divider
 * flourish. Palette: ivory #fdfaf6, blush #d97a99, champagne #c3a26a,
 * warm brown #4a423d. Vector = transparent outside the ring, crisp at any
 * size. Keep in sync with public/rm-logo.svg (favicon + external uses).
 */
export function LogoMark({
  className,
  title = 'RM — Roli Makeover & Beauty Salon',
}: LogoMarkProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label={title}
      focusable="false"
    >
      <defs>
        <linearGradient id="rmGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e9d9ae" />
          <stop offset="38%" stopColor="#c3a26a" />
          <stop offset="62%" stopColor="#a98751" />
          <stop offset="100%" stopColor="#d9c088" />
        </linearGradient>
        <linearGradient id="rmGoldSoft" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#e6d3a3" />
          <stop offset="100%" stopColor="#b08e57" />
        </linearGradient>
      </defs>

      {/* Ivory disc + double champagne ring */}
      <circle cx="60" cy="60" r="56" fill="#fdfaf6" />
      <circle cx="60" cy="60" r="55" fill="none" stroke="url(#rmGold)" strokeWidth="1.8" />
      <circle
        cx="60"
        cy="60"
        r="49.5"
        fill="none"
        stroke="url(#rmGoldSoft)"
        strokeWidth="0.8"
        opacity="0.75"
      />

      {/* Crown crest centred on the inner ring */}
      <g fill="url(#rmGold)">
        <path d="M46.5 31 L50.5 20.5 L56 28 L60 18.5 L64 28 L69.5 20.5 L73.5 31 Z" />
        <rect x="46.5" y="31.8" width="27" height="2.6" rx="1.3" />
        <circle cx="50.5" cy="18.6" r="1.9" />
        <circle cx="60" cy="16.4" r="2.2" />
        <circle cx="69.5" cy="18.6" r="1.9" />
      </g>

      {/* Subtle feminine profile sweep (left) + mirrored hair sweep (right) */}
      <path
        d="M24 44 C18 56 19 70 26 81"
        fill="none"
        stroke="#d97a99"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />
      <path
        d="M96 44 C102 56 101 70 94 81"
        fill="none"
        stroke="#c3a26a"
        strokeWidth="1.6"
        strokeLinecap="round"
        opacity="0.7"
      />

      {/* Interlocked RM monogram */}
      <text
        x="61"
        y="82"
        textAnchor="middle"
        fontFamily="'Playfair Display', Georgia, 'Times New Roman', serif"
        fontSize="47"
        fontWeight="600"
        letterSpacing="-3"
        fill="url(#rmGold)"
      >
        RM
      </text>

      {/* Divider flourish */}
      <g stroke="#bfa06d" strokeWidth="1.2" strokeLinecap="round">
        <line x1="41" y1="93" x2="55" y2="93" />
        <line x1="65" y1="93" x2="79" y2="93" />
      </g>
      <rect
        x="57.8"
        y="90.8"
        width="4.4"
        height="4.4"
        transform="rotate(45 60 93)"
        fill="url(#rmGold)"
      />
      <circle cx="37" cy="93" r="1.5" fill="#d97a99" opacity="0.8" />
      <circle cx="83" cy="93" r="1.5" fill="#d97a99" opacity="0.8" />
    </svg>
  );
}
