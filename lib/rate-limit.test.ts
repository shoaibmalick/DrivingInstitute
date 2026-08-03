import { afterEach, describe, expect, it, vi } from "vitest";
import { rateLimit } from "./rate-limit";

describe("rateLimit", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("allows up to max requests for a key", () => {
    const key = "allows-up-to-max";
    for (let i = 0; i < 5; i++) {
      expect(rateLimit(key, { max: 5 }).success).toBe(true);
    }
  });

  it("blocks the request after max is reached", () => {
    const key = "blocks-after-max";
    for (let i = 0; i < 5; i++) {
      rateLimit(key, { max: 5 });
    }
    const result = rateLimit(key, { max: 5 });
    expect(result).toEqual({ success: false, remaining: 0 });
  });

  it("tracks each key independently", () => {
    const keyA = "independent-a";
    const keyB = "independent-b";
    for (let i = 0; i < 5; i++) {
      rateLimit(keyA, { max: 5 });
    }
    expect(rateLimit(keyA, { max: 5 }).success).toBe(false);
    expect(rateLimit(keyB, { max: 5 }).success).toBe(true);
  });

  it("reports remaining requests correctly", () => {
    const key = "remaining-count";
    expect(rateLimit(key, { max: 3 }).remaining).toBe(2);
    expect(rateLimit(key, { max: 3 }).remaining).toBe(1);
    expect(rateLimit(key, { max: 3 }).remaining).toBe(0);
  });

  it("allows requests again once the window elapses", () => {
    vi.useFakeTimers();
    const key = "window-elapses";

    for (let i = 0; i < 5; i++) {
      rateLimit(key, { max: 5, windowMs: 60_000 });
    }
    expect(rateLimit(key, { max: 5, windowMs: 60_000 }).success).toBe(false);

    vi.advanceTimersByTime(60_001);

    expect(rateLimit(key, { max: 5, windowMs: 60_000 }).success).toBe(true);
  });
});
