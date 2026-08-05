type RateLimitResult = { success: boolean; remaining: number };

const DEFAULT_WINDOW_MS = 60_000;
const DEFAULT_MAX_REQUESTS = 5;

const hits = new Map<string, number[]>();

/**
 * How often to sweep expired keys, and how many to examine per sweep.
 *
 * Without this the map only grows: every distinct IP that ever reached a
 * rate-limited route keeps an entry for the lifetime of the process, whether or
 * not it ever comes back. One visitor is nothing; a year of traffic is a leak,
 * and the entries that leak are precisely the one-time visitors a busy site has
 * most of.
 *
 * Amortised across calls rather than run on a timer, so it needs no lifecycle
 * management and cannot hold a serverless instance alive. The budget caps the
 * work any single request pays for.
 */
const SWEEP_EVERY_CALLS = 100;
const SWEEP_BUDGET = 500;

let callsSinceSweep = 0;

function sweep(now: number, windowMs: number): void {
  let examined = 0;
  for (const [key, timestamps] of hits) {
    if (examined >= SWEEP_BUDGET) break;
    examined += 1;

    const newest = timestamps[timestamps.length - 1];
    if (newest === undefined || now - newest >= windowMs) {
      hits.delete(key);
    }
  }
}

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

  callsSinceSweep += 1;
  if (callsSinceSweep >= SWEEP_EVERY_CALLS) {
    callsSinceSweep = 0;
    sweep(now, windowMs);
  }

  const timestamps = (hits.get(key) ?? []).filter((timestamp) => now - timestamp < windowMs);

  if (timestamps.length >= max) {
    hits.set(key, timestamps);
    return { success: false, remaining: 0 };
  }

  timestamps.push(now);
  hits.set(key, timestamps);
  return { success: true, remaining: max - timestamps.length };
}

/** Tracked key count. Exported for tests, not part of the public API. */
export function __trackedKeyCount(): number {
  return hits.size;
}

/** Clears all state. Exported for tests only. */
export function __resetRateLimit(): void {
  hits.clear();
  callsSinceSweep = 0;
}
