type RateLimitResult = { success: boolean; remaining: number };

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 5;

const hits = new Map<string, number[]>();

// In-memory only: state is per-process, so it resets on redeploy and isn't
// shared across serverless instances/regions. Fine for a single-instance
// deployment; swap for a distributed limiter (e.g. Upstash Redis) if a
// client's traffic needs cross-instance limiting — callers don't need to change.
export function rateLimit(
  key: string,
  opts: { windowMs?: number; max?: number } = {},
): RateLimitResult {
  const windowMs = opts.windowMs ?? DEFAULT_WINDOW_MS;
  const max = opts.max ?? DEFAULT_MAX_REQUESTS;
  const now = Date.now();

  const timestamps = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (timestamps.length >= max) {
    hits.set(key, timestamps);
    return { success: false, remaining: 0 };
  }

  timestamps.push(now);
  hits.set(key, timestamps);
  return { success: true, remaining: max - timestamps.length };
}
