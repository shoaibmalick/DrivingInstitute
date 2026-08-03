import { describe, expect, it } from "vitest";
import { calculateEstimate } from "./calculate-estimate";

describe("calculateEstimate", () => {
  it("returns null for an unknown service", () => {
    expect(calculateEstimate("does-not-exist", {})).toBeNull();
  });

  it("uses priceFrom as the base with no selections", () => {
    const estimate = calculateEstimate("teeth-whitening", {});
    expect(estimate).not.toBeNull();
    expect(estimate?.basePrice).toBe(249);
    expect(estimate?.lineItems).toEqual([]);
    expect(estimate?.total).toBe(249);
  });

  it("defaults basePrice to 0 for a service with no priceFrom", () => {
    const estimate = calculateEstimate("emergency-care", {});
    expect(estimate?.basePrice).toBe(0);
    expect(estimate?.total).toBe(0);
  });

  it("adds a boolean factor's price only when selected", () => {
    const unselected = calculateEstimate("teeth-whitening", {
      "sensitive-teeth-treatment": false,
    });
    expect(unselected?.total).toBe(249);

    const selected = calculateEstimate("teeth-whitening", {
      "sensitive-teeth-treatment": true,
    });
    expect(selected?.total).toBe(289); // 249 + 40
    expect(selected?.lineItems).toEqual([
      { label: "Sensitive-teeth treatment add-on", amount: 40 },
    ]);
  });

  it("multiplies a quantity factor by units within range", () => {
    const estimate = calculateEstimate("invisalign", { "aligner-sets": 2 });
    // 3500 base + 2 * 150 = 3800
    expect(estimate?.total).toBe(3800);
    expect(estimate?.lineItems).toEqual([{ label: "Number of aligner sets (2)", amount: 300 }]);
  });

  it("clamps a quantity factor to its configured max", () => {
    const estimate = calculateEstimate("invisalign", { "aligner-sets": 99 });
    // clamped to maxUnits (6): 3500 + 6 * 150 = 4400
    expect(estimate?.total).toBe(4400);
  });

  it("clamps a quantity factor to its configured min when below it", () => {
    const estimate = calculateEstimate("invisalign", { "aligner-sets": 0.5 });
    // clamped up to minUnits (1): 3500 + 1 * 150 = 3650
    expect(estimate?.total).toBe(3650);
  });

  it("ignores a zero or negative quantity selection entirely", () => {
    const estimate = calculateEstimate("invisalign", { "aligner-sets": 0 });
    expect(estimate?.lineItems).toEqual([]);
    expect(estimate?.total).toBe(3500);
  });

  it("combines multiple factors on the same service", () => {
    const estimate = calculateEstimate("invisalign", {
      "aligner-sets": 3,
      retainers: true,
    });
    // 3500 + 3*150 + 200 = 4150
    expect(estimate?.total).toBe(4150);
    expect(estimate?.lineItems).toHaveLength(2);
  });

  it("ignores an unrelated key and never trusts a client-submitted total", () => {
    // "total" isn't a real factor id on any service — proves the function
    // only ever derives its own total from known factors, never a passed-in value.
    const estimate = calculateEstimate("invisalign", { "aligner-sets": 1, total: 1 });
    expect(estimate?.total).toBe(3650);
  });
});
