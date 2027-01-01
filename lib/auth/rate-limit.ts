/**
 * Best-effort in-memory throttle for owner sign-in. It lives per server
 * instance (no shared store is provisioned yet), so it slows repeated guesses
 * against one instance rather than acting as a global lockout.
 */

const WINDOW_MS = 10 * 60 * 1000;
const MAX_FAILURES_PER_WINDOW = 5;
const MAX_TRACKED_KEYS = 500;

type Bucket = { failures: number; resetAt: number };

const buckets = new Map<string, Bucket>();

function prune(now: number): void {
  if (buckets.size < MAX_TRACKED_KEYS) return;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) buckets.delete(key);
  }
}

export function checkLoginRateLimit(
  key: string,
  now = Date.now(),
): { allowed: boolean; retryAfterSeconds: number } {
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) return { allowed: true, retryAfterSeconds: 0 };
  if (bucket.failures < MAX_FAILURES_PER_WINDOW) return { allowed: true, retryAfterSeconds: 0 };
  return { allowed: false, retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)) };
}

export function recordLoginFailure(key: string, now = Date.now()): void {
  prune(now);
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { failures: 1, resetAt: now + WINDOW_MS });
    return;
  }
  bucket.failures += 1;
}

export function clearLoginFailures(key: string): void {
  buckets.delete(key);
}
