import { describe, expect, it } from "vitest";

import {
  compare,
  isFailure,
  normalize,
  parseAllowlist,
  type AllowEntry,
  type FileSide,
} from "@/scripts/check-drift";

function side(files: Record<string, string>): FileSide {
  return {
    paths: new Set(Object.keys(files)),
    read: (path) => {
      const content = files[path];
      if (content === undefined) throw new Error(`no such file: ${path}`);
      return content;
    },
  };
}

describe("normalize", () => {
  /**
   * The noise this tool exists to suppress, taken from the real drift between
   * the template and Smile Studio Dental: the same code, in one client's
   * vocabulary. Seventeen of eighteen flagged files looked like this.
   */
  it("treats client vocabulary and fixture data as identical", () => {
    const template = `
      /** Resolves the business's stored configuration. */
      const from = "Acme Dental <hello@business.test>";
      // a whole-line comment about customers
      export function send(to: string) { return to; }
    `;
    const client = `
      /** Resolves the practice's stored configuration. */
      const from = "Smile Studio Dental <hello@smilestudiodental.test>";
      // a whole-line comment about patients
      export function send(to: string) { return to; }
    `;

    expect(normalize(template)).toBe(normalize(client));
  });

  /**
   * The signal. This is the fix that was actually stranded in the dental repo:
   * `serialiseJsonLd` escaping the rest of the script-context surface rather
   * than only `<`. If normalization ever hides this, the tool is worthless.
   */
  it("still sees a real change to what code does", () => {
    const before = `export function serialiseJsonLd(data: unknown): string {
      return JSON.stringify(data).replace(/</g, "\\\\u003c");
    }`;
    const after = `export function serialiseJsonLd(data: unknown): string {
      return JSON.stringify(data).replace(SCRIPT_UNSAFE_PATTERN, (char) => SCRIPT_UNSAFE[char] ?? char);
    }`;

    expect(normalize(before)).not.toBe(normalize(after));
  });

  it("sees an added test case", () => {
    const before = `describe("x", () => { it("a", () => {}); });`;
    const after = `describe("x", () => { it("a", () => {}); it("b", () => {}); });`;

    expect(normalize(before)).not.toBe(normalize(after));
  });

  /**
   * The failure mode that actually bit while building this: a normalizer that
   * errors or over-matches returns nothing, every file compares equal to every
   * other, and the report says "no drift". A drift detector that fails to
   * all-clear is worse than none, because it is trusted.
   */
  it("never reduces real code to nothing", () => {
    const source = `const a = "only a string";\nexport const b = 1;`;

    expect(normalize(source)).not.toBe("");
    expect(normalize(source)).toContain("export const b = 1;");
  });

  it("does not let an apostrophe in prose swallow the code after it", () => {
    const withProse = `/** The owner's mailbox. */\nexport const KEY = 1;`;
    const withoutProse = `/** Nothing notable. */\nexport const KEY = 1;`;

    expect(normalize(withProse)).toBe(normalize(withoutProse));
    expect(normalize(withProse)).toContain("export const KEY = 1;");
  });

  it("ignores indentation, blank lines and line endings", () => {
    expect(normalize("if (a) {\r\n\r\n    return b;\r\n}")).toBe(
      normalize("if (a) {\n  return b;\n}"),
    );
  });
});

describe("compare", () => {
  const noAllowlist: AllowEntry[] = [];

  it("reports nothing when the behavioural surface matches", () => {
    const files = { "lib/a.ts": "export const a = 1;" };

    expect(compare(side(files), side(files), noAllowlist)).toEqual([]);
  });

  it("flags a file the template has and the client does not", () => {
    const findings = compare(
      side({}),
      side({ "lib/seed-guard.ts": "export const x = 1;" }),
      noAllowlist,
    );

    expect(findings).toEqual([{ path: "lib/seed-guard.ts", classification: "MISSING" }]);
    expect(findings.every(isFailure)).toBe(true);
  });

  it("flags a file whose behaviour differs", () => {
    const findings = compare(
      side({ "lib/a.ts": `export const a = 2;` }),
      side({ "lib/a.ts": `export const a = 1;` }),
      noAllowlist,
    );

    expect(findings).toEqual([{ path: "lib/a.ts", classification: "DIVERGED" }]);
  });

  /**
   * Golden Fork has menuService.ts because restaurants have menus. Failing on
   * that would make the report noise, and a noisy report gets ignored — which
   * is the state this tool is trying to fix, not reproduce.
   */
  it("notes a client-specific file without failing on it", () => {
    const findings = compare(
      side({ "server/services/menuService.ts": "export const m = 1;" }),
      side({}),
      noAllowlist,
    );

    expect(findings).toEqual([{ path: "server/services/menuService.ts", classification: "EXTRA" }]);
    expect(findings.some(isFailure)).toBe(false);
  });

  it("excuses an allowlisted divergence but still lists it", () => {
    const findings = compare(
      side({ "lib/theme.ts": "export const t = 2;" }),
      side({ "lib/theme.ts": "export const t = 1;" }),
      [{ path: "lib/theme.ts", reason: "client design system adds type/spacing/motion tokens" }],
    );

    expect(findings).toHaveLength(1);
    expect(findings[0]?.allowedReason).toBe("client design system adds type/spacing/motion tokens");
    expect(isFailure(findings[0]!)).toBe(false);
  });

  it("does not let an allowlist entry hide a different file", () => {
    const findings = compare(
      side({ "lib/theme.ts": "export const t = 2;", "lib/email.ts": "export const e = 2;" }),
      side({ "lib/theme.ts": "export const t = 1;", "lib/email.ts": "export const e = 1;" }),
      [{ path: "lib/theme.ts", reason: "design system" }],
    );

    expect(findings.filter(isFailure).map((f) => f.path)).toEqual(["lib/email.ts"]);
  });
});

describe("parseAllowlist", () => {
  it("accepts entries carrying a reason", () => {
    expect(parseAllowlist(`[{ "path": "lib/theme.ts", "reason": "design system" }]`)).toEqual([
      { path: "lib/theme.ts", reason: "design system" },
    ]);
  });

  /**
   * The reason is the whole value of an entry. Without it a future reader
   * cannot tell an intentional exemption from one someone added to make the
   * build go green.
   */
  it("rejects an entry with no reason", () => {
    expect(() => parseAllowlist(`[{ "path": "lib/theme.ts" }]`)).toThrow(
      /needs a non-empty "reason"/,
    );
    expect(() => parseAllowlist(`[{ "path": "lib/theme.ts", "reason": "   " }]`)).toThrow(/reason/);
  });

  it("rejects an entry with no path", () => {
    expect(() => parseAllowlist(`[{ "reason": "because" }]`)).toThrow(/needs a non-empty "path"/);
  });

  it("rejects a non-array document", () => {
    expect(() => parseAllowlist(`{ "lib/theme.ts": "design system" }`)).toThrow(/JSON array/);
  });
});
