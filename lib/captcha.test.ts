import { beforeAll, describe, expect, it } from "vitest";
import { __CAPTCHA_TTL_MS, __DIGIT_COUNT, createCaptcha, verifyCaptcha } from "./captcha";

beforeAll(() => {
  process.env.AUTH_SECRET ??= "test-secret-for-captcha-tests-only";
});

/**
 * Recovers the expected answer the way only the server can — by asking for a
 * challenge and reading it back through a successful verification.
 *
 * There is deliberately no way to read the answer out of the token or the SVG,
 * which is the whole point, so the tests below brute-force the 10,000-value
 * space once rather than reaching inside the module.
 */
function solve(token: string): string {
  for (let i = 0; i < 10 ** __DIGIT_COUNT; i += 1) {
    const guess = String(i).padStart(__DIGIT_COUNT, "0");
    if (verifyCaptcha(token, guess, { consume: false }) === "ok") return guess;
  }
  throw new Error("no answer verified — the token does not match any digit string");
}

describe("createCaptcha", () => {
  /**
   * The bug this pins. The first version put the answer into the token in
   * plaintext and merely signed it — but the token travels to the browser in a
   * hidden form field, so a bot could read `4821` straight out of the HTML and
   * never look at the picture. Signing proves the server issued it; it hides
   * nothing. The token has to be *encrypted*.
   */
  it("does not leak the answer in the token", () => {
    const { token } = createCaptcha();
    const answer = solve(token);

    expect(token).not.toContain(answer);
    // Nor in any obvious encoding of it.
    expect(Buffer.from(token).toString("utf8")).not.toContain(answer);
    expect(token.replace(/[^0-9]/g, "")).not.toContain(answer);
  });

  /**
   * The other half of the same property. If the digits were SVG `<text>` the
   * answer would be sitting in the markup; they are drawn as line segments so
   * that reading the DOM tells a script nothing.
   */
  it("does not leak the answer in the rendered image", () => {
    const { token, svg } = createCaptcha();
    const answer = solve(token);

    expect(svg).not.toContain(answer);
    expect(svg).not.toContain("<text");
    // Only path geometry and the accessible label, which is generic.
    expect(svg).toContain("<path");
  });

  it("issues a different challenge every time", () => {
    const first = createCaptcha();
    const second = createCaptcha();

    expect(first.token).not.toBe(second.token);
    expect(first.svg).not.toBe(second.svg);
  });
});

describe("verifyCaptcha", () => {
  it("accepts the right answer", () => {
    const { token } = createCaptcha();
    expect(verifyCaptcha(token, solve(token))).toBe("ok");
  });

  it("tolerates surrounding whitespace", () => {
    const { token } = createCaptcha();
    expect(verifyCaptcha(token, `  ${solve(token)} `)).toBe("ok");
  });

  it("rejects a wrong answer", () => {
    const { token } = createCaptcha();
    const wrong = solve(token) === "0000" ? "1111" : "0000";

    expect(verifyCaptcha(token, wrong)).toBe("wrong");
  });

  it("rejects a missing token or answer", () => {
    const { token } = createCaptcha();

    expect(verifyCaptcha(undefined, "1234")).toBe("invalid");
    expect(verifyCaptcha(token, undefined)).toBe("invalid");
    expect(verifyCaptcha(token, "")).toBe("invalid");
  });

  it("rejects a token that was not issued by this server", () => {
    expect(verifyCaptcha("not-a-token", "1234")).toBe("invalid");
    expect(verifyCaptcha("aaa.bbb.ccc", "1234")).toBe("invalid");
  });

  it("rejects a tampered token", () => {
    const { token } = createCaptcha();
    const answer = solve(token);

    // Flip a character in the ciphertext. GCM's auth tag must catch it.
    const [iv, ciphertext, tag] = token.split(".");
    const flipped = ciphertext!.startsWith("A")
      ? `B${ciphertext!.slice(1)}`
      : `A${ciphertext!.slice(1)}`;

    expect(verifyCaptcha(`${iv}.${flipped}.${tag}`, answer)).toBe("invalid");
  });

  it("rejects an expired challenge", () => {
    const issued = Date.now();
    const { token } = createCaptcha(issued);
    const answer = solve(token);

    expect(verifyCaptcha(token, answer, { now: issued + __CAPTCHA_TTL_MS + 1 })).toBe("expired");
  });

  /**
   * The property that makes this worth having at all. Without a burned nonce a
   * bot solves one challenge and replays that token forever — unlimited wrong
   * password attempts, which is exactly what this was added to stop.
   */
  it("lets one solved challenge buy exactly one attempt", () => {
    const { token } = createCaptcha();
    const answer = solve(token);

    expect(verifyCaptcha(token, answer)).toBe("ok");
    expect(verifyCaptcha(token, answer)).toBe("replayed");
    expect(verifyCaptcha(token, answer)).toBe("replayed");
  });

  /**
   * Two callers check the same answer — the server action so it can say "that
   * didn't match", and authorize() because that is the choke point a bot
   * posting straight to /api/auth/callback/admin also passes. If both burned
   * the nonce, every real sign-in would fail on the second check.
   */
  it("does not spend the challenge when only peeking", () => {
    const { token } = createCaptcha();
    const answer = solve(token);

    expect(verifyCaptcha(token, answer, { consume: false })).toBe("ok");
    expect(verifyCaptcha(token, answer, { consume: false })).toBe("ok");
    // Still usable for the one real attempt.
    expect(verifyCaptcha(token, answer)).toBe("ok");
  });

  it("reports a replay even when only peeking", () => {
    const { token } = createCaptcha();
    const answer = solve(token);

    expect(verifyCaptcha(token, answer)).toBe("ok");
    // The action must not cheerfully accept what authorize() will reject.
    expect(verifyCaptcha(token, answer, { consume: false })).toBe("replayed");
  });

  it("does not spend the challenge on a wrong answer", () => {
    // A typo must not force the user to fetch a whole new challenge.
    const { token } = createCaptcha();
    const answer = solve(token);
    const wrong = answer === "0000" ? "1111" : "0000";

    expect(verifyCaptcha(token, wrong)).toBe("wrong");
    expect(verifyCaptcha(token, answer)).toBe("ok");
  });
});
