/**
 * Small in-memory sliding-window limiter for the auth endpoints.
 * Enough to blunt brute force on a single instance; swap for a shared store
 * (Redis/Upstash) if you ever run more than one process.
 */
type Bucket = number[];

const buckets = new Map<string, Bucket>();

export type Limit = { ok: true } | { ok: false; retryAfterSec: number };

export function rateLimit(key: string, limit: number, windowMs: number, now = Date.now()): Limit {
  const hits = (buckets.get(key) ?? []).filter((t) => now - t < windowMs);
  if (hits.length >= limit) {
    buckets.set(key, hits);
    const retryAfterSec = Math.max(1, Math.ceil((windowMs - (now - hits[0])) / 1000));
    return { ok: false, retryAfterSec };
  }
  hits.push(now);
  buckets.set(key, hits);
  if (buckets.size > 5000) {
    // crude cleanup so the map cannot grow forever
    for (const [k, v] of buckets) {
      if (v.every((t) => now - t > windowMs)) buckets.delete(k);
    }
  }
  return { ok: true };
}

/** For tests only. */
export function resetRateLimits() {
  buckets.clear();
}

/**
 * Who is calling? X-Forwarded-For can be forged by the client, so it is only
 * believed when TRUST_PROXY=true (you are behind a proxy that appends the real
 * address). The proxy adds the client address LAST, so we read the last entry.
 * Brute force on one account is also stopped per identifier, so a forged
 * address cannot be used to guess passwords.
 */
export function clientKey(req: Request): string {
  if (process.env.TRUST_PROXY === "true") {
    const fwd = req.headers.get("x-forwarded-for");
    if (fwd) {
      const parts = fwd.split(",").map((s) => s.trim()).filter(Boolean);
      if (parts.length) return parts[parts.length - 1];
    }
    const real = req.headers.get("x-real-ip");
    if (real) return real.trim();
  }
  return "shared";
}
