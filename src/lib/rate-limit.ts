import "server-only";
import { headers } from "next/headers";

/*
 * Fixed-window in-memory limiter. Adequate for a single-instance deployment;
 * for multi-instance hosting, back this with Redis or similar.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export async function clientIp() {
  const h = await headers();
  return (h.get("x-forwarded-for")?.split(",")[0] || h.get("x-real-ip") || "unknown").trim();
}

export async function rateLimit(scope: string, limit: number, windowMs: number, key?: string) {
  const id = `${scope}:${key ?? (await clientIp())}`;
  const now = Date.now();
  const bucket = buckets.get(id);
  if (!bucket || bucket.resetAt < now) {
    buckets.set(id, { count: 1, resetAt: now + windowMs });
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (v.resetAt < now) buckets.delete(k);
    }
    return { ok: true };
  }
  bucket.count += 1;
  return { ok: bucket.count <= limit, retryAfterMs: bucket.resetAt - now };
}

export function resetRateLimit(scope: string, key: string) {
  buckets.delete(`${scope}:${key}`);
}
