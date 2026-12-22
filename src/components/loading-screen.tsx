import { LogoMark } from '@/components/logo-mark';

/** Branded loading state shown while a route's server data is loading. */
export function LoadingScreen() {
  return (
    <div
      role="status"
      className="flex min-h-[60vh] flex-col items-center justify-center gap-4 px-4 text-center"
    >
      <LogoMark className="h-20 w-20 motion-safe:animate-pulse" title="" />
      <p className="text-sm text-ink-soft">Loading…</p>
    </div>
  );
}
