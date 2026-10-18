import { describe, expect, it } from "vitest";

import {
  courseCatalogSchema,
  formatPrice,
  parsePrice,
  type SaveCourseCatalogInput,
  saveCourseCatalogSchema,
  toCatalog,
} from "./course-catalog.schema";

/*
 * A small fixture rather than the real config, so these tests do not move
 * when Northline's prices do.
 */
function validInput(): SaveCourseCatalogInput {
  const tier = (tier: "SILVER" | "GOLD" | "PLATINUM", price: number) => ({
    tier,
    name: tier.toLowerCase(),
    description: "A package.",
    price,
    inCarHours: 10,
    roadTestVehicle: tier !== "SILVER",
    includes: [{ text: "Lessons", isUpgrade: false }],
  });
  const lesson = (licence: "G2" | "G") => ({
    licence,
    heading: `${licence} lessons`,
    audience: "Learners.",
    blurb: "Driving.",
    hourlyPrice: 55,
    skills: ["Parking"],
    packages: [
      { hours: 5, price: 385 },
      { hours: 1, price: 205 },
    ],
  });
  return {
    tiers: [tier("SILVER", 550), tier("GOLD", 700), tier("PLATINUM", 760)],
    lessonClasses: [lesson("G2"), lesson("G")],
  };
}

describe("saveCourseCatalogSchema", () => {
  it("accepts a complete catalogue", () => {
    expect(saveCourseCatalogSchema.safeParse(validInput()).success).toBe(true);
  });

  it("rejects a missing tier", () => {
    const input = validInput();
    input.tiers = input.tiers.slice(0, 2);
    expect(saveCourseCatalogSchema.safeParse(input).success).toBe(false);
  });

  it("rejects a duplicated tier", () => {
    const input = validInput();
    input.tiers[2] = { ...input.tiers[1]! };
    expect(saveCourseCatalogSchema.safeParse(input).success).toBe(false);
  });

  /** Every tier is a full BDE course; fewer in-car hours than the MTO core is not one. */
  it("rejects a package with fewer in-car hours than the BDE core", () => {
    const input = validInput();
    input.tiers[0]!.inCarHours = 8;
    const result = saveCourseCatalogSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/BDE course requires/);
  });

  it("rejects two road-test packages with the same hours", () => {
    const input = validInput();
    input.lessonClasses[0]!.packages.push({ hours: 5, price: 400 });
    const result = saveCourseCatalogSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/same number of hours/);
  });

  it.each([
    ["negative", -5],
    ["zero", 0],
    ["fraction of a cent", 55.555],
    ["missing", null],
  ])("rejects a %s price with a message naming it", (_label, price) => {
    const input = validInput() as unknown as { tiers: { price: unknown }[] };
    input.tiers[0]!.price = price;
    const result = saveCourseCatalogSchema.safeParse(input);
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/price for a package/);
  });

  it("rejects a blank package name", () => {
    const input = validInput();
    input.tiers[0]!.name = "   ";
    expect(saveCourseCatalogSchema.safeParse(input).success).toBe(false);
  });
});

describe("prices", () => {
  it("formats whole dollars without cents and cents with two places", () => {
    expect(formatPrice(550)).toBe("$550");
    expect(formatPrice(55.5)).toBe("$55.50");
  });

  it("parses a display price, and refuses anything that is not a plain amount", () => {
    expect(parsePrice("$550")).toBe(550);
    expect(parsePrice("$55.50")).toBe(55.5);
    expect(parsePrice("REPLACE_WITH_PRICE")).toBeNull();
    expect(parsePrice("from $550")).toBeNull();
  });
});

describe("toCatalog", () => {
  it("produces a catalogue the site's own schema accepts, packages sorted by hours", () => {
    const parsed = saveCourseCatalogSchema.parse(validInput());
    const catalog = toCatalog(parsed);

    expect(courseCatalogSchema.safeParse(catalog).success).toBe(true);
    expect(catalog.tiers[0]!.price).toBe("$550");
    expect(catalog.lessonClasses[0]!.packages.map((pack) => pack.hours)).toEqual([1, 5]);
    // The gauge is not on the form; it comes from config.
    expect(catalog.lessonClasses[0]!.gauge.speedKmh).toBeGreaterThan(0);
  });
});
