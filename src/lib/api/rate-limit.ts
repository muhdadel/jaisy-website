import { env } from "@/lib/env";

/**
 * Minimal in-memory fixed-window rate limiter for the one publicly exposed
 * endpoint. Adequate for a single-instance deployment; swap for Upstash/Redis
 * when the app is scaled horizontally in Phase 2.
 */
interface Window {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Window>();
const MAX_BUCKETS = 5_000;

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

export function rateLimit(
  key: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(key);

  if (!existing || existing.resetAt <= now) {
    // Cheap eviction so a flood of unique IPs can't grow the map unbounded.
    if (buckets.size > MAX_BUCKETS) buckets.clear();
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return { allowed: true, remaining: limit - 1, retryAfterSeconds: 0 };
  }

  existing.count += 1;
  const allowed = existing.count <= limit;

  return {
    allowed,
    remaining: Math.max(0, limit - existing.count),
    retryAfterSeconds: allowed
      ? 0
      : Math.ceil((existing.resetAt - now) / 1000),
  };
}

/**
 * Client IP from X-Forwarded-For, read from the right: each trusted proxy
 * appends the address it saw, so entries to the left are client-controlled.
 * `trustedHops` is the number of proxies in front of the app (TRUST_PROXY_HOPS).
 */
export function getClientIp(headers: Headers, trustedHops = env.TRUST_PROXY_HOPS): string {
  const forwarded = headers
    .get("x-forwarded-for")
    ?.split(",")
    .map((part) => part.trim())
    .filter(Boolean);
  if (trustedHops > 0 && forwarded && forwarded.length > 0) {
    return forwarded[Math.max(0, forwarded.length - trustedHops)]!;
  }
  return headers.get("x-real-ip")?.trim() || "unknown";
}
