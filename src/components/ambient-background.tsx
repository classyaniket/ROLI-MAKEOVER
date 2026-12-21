/**
 * Slow ambient gradient wash + a few soft floating glow shapes.
 * All motion is disabled automatically under prefers-reduced-motion (see
 * globals.css), and the layer is purely decorative (aria-hidden).
 */
export function AmbientBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="ambient-gradient absolute inset-0" />
      <div className="glow-orb left-[-8%] top-[8%] h-72 w-72 animate-float bg-blush-300/40" />
      <div className="glow-orb right-[-6%] top-[32%] h-64 w-64 animate-float-slow bg-champagne-200/50" />
      <div className="glow-orb bottom-[6%] left-[35%] h-56 w-56 animate-float bg-blush-200/40 [animation-delay:-6s]" />
    </div>
  );
}
