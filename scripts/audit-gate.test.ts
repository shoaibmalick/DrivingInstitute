import { describe, expect, it } from "vitest";

import {
  collectAdvisories,
  evaluate,
  isFailure,
  parseAuditAllowlist,
  type Advisory,
} from "@/scripts/audit-gate";

/** The shape of the real braces report: one advisory, repeated down the chain. */
const BRACES_REPORT = {
  vulnerabilities: {
    braces: {
      via: [
        {
          source: 1240992,
          name: "braces",
          title: "braces vulnerable to stack-exhaustion denial of service",
          url: "https://github.com/advisories/GHSA-vfj7-8cjw-p6xm",
          severity: "high",
          range: "<=3.0.3",
        },
      ],
    },
    micromatch: { via: ["braces"] },
    "fast-glob": { via: ["micromatch"] },
  },
};

function advisory(id: string, severity = "high"): Advisory {
  return { id, title: "t", packageName: "p", severity, range: "*" };
}

const ALLOW = [{ advisory: "GHSA-vfj7-8cjw-p6xm", reason: "dev tooling only" }];

describe("collectAdvisories", () => {
  it("reports each advisory once, however many packages it flows through", () => {
    const found = collectAdvisories(BRACES_REPORT);
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ id: "GHSA-vfj7-8cjw-p6xm", packageName: "braces" });
  });

  it("treats an empty report as clean", () => {
    expect(collectAdvisories({})).toEqual([]);
  });
});

describe("parseAuditAllowlist", () => {
  it("requires a reason", () => {
    expect(() =>
      parseAuditAllowlist(JSON.stringify([{ advisory: "GHSA-vfj7-8cjw-p6xm", reason: " " }])),
    ).toThrow(/reason/);
  });

  /** Keyed by package, one exemption would excuse every future advisory in it. */
  it("refuses a package name in place of an advisory id", () => {
    expect(() =>
      parseAuditAllowlist(JSON.stringify([{ advisory: "braces", reason: "x" }])),
    ).toThrow(/GHSA/);
  });
});

describe("evaluate", () => {
  it("fails on a high advisory nobody has excused", () => {
    const verdict = evaluate([advisory("GHSA-aaaa-bbbb-cccc")], ALLOW, () => false);
    expect(verdict.blocking.map((a) => a.id)).toEqual(["GHSA-aaaa-bbbb-cccc"]);
    expect(isFailure(verdict)).toBe(true);
  });

  it("passes an allowlisted advisory that still has no fix", () => {
    const verdict = evaluate(collectAdvisories(BRACES_REPORT), ALLOW, () => false);
    expect(verdict.excused).toHaveLength(1);
    expect(isFailure(verdict)).toBe(false);
  });

  /** The exemption's only reason is "no fix exists"; it must expire with it. */
  it("fails again once a fix for an allowlisted advisory is released", () => {
    const verdict = evaluate(collectAdvisories(BRACES_REPORT), ALLOW, () => true);
    expect(verdict.fixReleased).toHaveLength(1);
    expect(isFailure(verdict)).toBe(true);
  });

  it("ignores moderate and low, like --audit-level=high", () => {
    const verdict = evaluate([advisory("GHSA-aaaa-bbbb-cccc", "moderate")], [], () => false);
    expect(isFailure(verdict)).toBe(false);
  });

  it("reports an entry that matches nothing as stale without failing", () => {
    const verdict = evaluate([], ALLOW, () => false);
    expect(verdict.stale).toEqual(ALLOW);
    expect(isFailure(verdict)).toBe(false);
  });
});
