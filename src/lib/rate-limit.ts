/**
 * Fixed-window / sliding-window rate limiter for public endpoints.
 *
 * In-memory per instance — appropriate for a single Node deployment. For
 * horizontally scaled production, swap for a shared store (e.g. Upstash Redis
 * or a Supabase-backed counter). The interface below is the seam.
 */

interface Bucket {
  hits: number[];
}

const STORE_KEY = '__roli_rate_limit_store__';

interface Store {
  [key: string]: Bucket;
}

function getStore(): Store {
  const g = globalThis as unknown as Record<string, Store | undefined>;
  if (!g[STORE_KEY]) g[STORE_KEY] = {};
  return g[STORE_KEY]!;
}

export interface RateLimitResult {
  ok: boolean;
  /** Seconds until the next attempt is allowed (when not ok). */
  retryAfter: number;
  remaining: number;
}

export function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
  now: number = Date.now(),
): RateLimitResult {
  const store = getStore();
  const bucket = (store[key] ??= { hits: [] });

  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);

  if (bucket.hits.length >= limit) {
    const oldest = bucket.hits[0];
    const retryAfter = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    return { ok: false, retryAfter, remaining: 0 };
  }

  bucket.hits.push(now);
  return { ok: true, retryAfter: 0, remaining: limit - bucket.hits.length };
}

/** Test helper — clears all buckets. */
export function resetRateLimits(): void {
  const g = globalThis as unknown as Record<string, Store | undefined>;
  delete g[STORE_KEY];
}
