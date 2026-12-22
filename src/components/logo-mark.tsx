interface LogoMarkProps {
  className?: string;
  /** Accessible name; pass "" only when decorative (surrounded by text). */
  title?: string;
}

/**
 * The RM monogram: interlinked R + M in deep maroon (#6B1F36), transparent
 * background. public/rm-logo.svg is the ONE logo asset — header, footer,
 * auth, admin, loading screens and the favicon all use that same file.
 */
export function LogoMark({
  className,
  title = 'RM — Roli Makeover & Beauty Salon',
}: LogoMarkProps) {
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img src="/rm-logo.svg" alt={title} width={120} height={120} className={className} />
  );
}
