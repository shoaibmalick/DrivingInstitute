import { z } from "zod";

import { lessonClasses, lessonClassSchema } from "@/config/content/lesson-packages";
import { BDE_CORE, packageTierSchema } from "@/config/content/packages";

/**
 * The course catalogue: what /packages, /courses, the homepage and /book show.
 *
 * Two shapes, deliberately:
 *
 * - `courseCatalogSchema` is the catalogue as the site renders it, built from
 *   the two config schemas so a stored catalogue and the config defaults can
 *   never disagree about shape. Prices are display strings ("$550"), as they
 *   are in config.
 * - `saveCourseCatalogSchema` is what the dashboard form sends. Prices are
 *   numbers, because the hours planner and the "best value" badge do
 *   arithmetic on them, and a typed "five fifty" or "$550 + tax" would quietly
 *   turn those into nothing. `toCatalog` formats them on the way in.
 *
 * The set of tiers and licences is fixed. An enquiry stores its tier as a
 * Prisma enum, and pages link to `#package-silver` and `#g2`, so adding or
 * removing a tier is a code change, not a form field.
 */

const TIERS = ["SILVER", "GOLD", "PLATINUM"] as const;
const LICENCES = ["G2", "G"] as const;

/** Exactly one of each expected value, in any order. */
function requireEach(
  values: string[],
  expected: readonly string[],
  label: string,
  path: (string | number)[],
  ctx: z.RefinementCtx,
) {
  for (const value of expected) {
    if (values.filter((v) => v === value).length !== 1) {
      ctx.addIssue({
        code: "custom",
        path,
        message: `The catalogue needs exactly one ${value} ${label}.`,
      });
    }
  }
  if (values.length !== expected.length) {
    ctx.addIssue({ code: "custom", path, message: `Only ${expected.join(", ")} are allowed.` });
  }
}

function requireUniqueHours(
  packages: { hours: number }[],
  licence: string,
  path: (string | number)[],
  ctx: z.RefinementCtx,
) {
  const hours = packages.map((pack) => pack.hours);
  if (new Set(hours).size !== hours.length) {
    ctx.addIssue({
      code: "custom",
      path,
      message: `Two ${licence} road-test packages have the same number of hours.`,
    });
  }
}

/** The checks both shapes share: which tiers and licences, and unique hours. */
function refineCatalog(
  catalog: {
    tiers: { tier: string }[];
    lessonClasses: { licence: string; packages: { hours: number }[] }[];
  },
  ctx: z.RefinementCtx,
) {
  requireEach(
    catalog.tiers.map((tier) => tier.tier),
    TIERS,
    "package",
    ["tiers"],
    ctx,
  );
  requireEach(
    catalog.lessonClasses.map((lesson) => lesson.licence),
    LICENCES,
    "lesson class",
    ["lessonClasses"],
    ctx,
  );
  catalog.lessonClasses.forEach((lesson, index) =>
    requireUniqueHours(lesson.packages, lesson.licence, ["lessonClasses", index, "packages"], ctx),
  );
}

export const courseCatalogSchema = z
  .object({
    tiers: z.array(packageTierSchema),
    lessonClasses: z.array(lessonClassSchema),
  })
  .superRefine(refineCatalog);

export type CourseCatalog = z.infer<typeof courseCatalogSchema>;

/** Whole dollars or dollars and cents, never a fraction of a cent. */
const price = (what: string) =>
  z
    .number({ error: `Enter a price for ${what}.` })
    .positive(`The price for ${what} must be more than $0.`)
    .max(100_000, `The price for ${what} looks too high.`)
    .refine((value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-6, {
      message: `The price for ${what} can have at most two decimal places.`,
    });

const hours = (what: string) =>
  z
    .number({ error: `Enter the hours for ${what}.` })
    .int(`The hours for ${what} must be a whole number.`)
    .min(1, `The hours for ${what} must be at least 1.`)
    .max(100, `The hours for ${what} look too high.`);

const text = (what: string, max: number) =>
  z.string().trim().min(1, `${what} cannot be empty.`).max(max, `${what} is too long.`);

const tierInputSchema = z.object({
  tier: z.enum(TIERS),
  name: text("A package name", 40),
  description: text("A package description", 400),
  price: price("a package"),
  // Every tier is a full BDE course, and the MTO fixes its in-car core. A tier
  // below that would be a course Northline cannot certify.
  inCarHours: hours("a package").min(
    BDE_CORE.inCarHours,
    `Every package includes the ${BDE_CORE.inCarHours} in-car hours the BDE course requires.`,
  ),
  roadTestVehicle: z.boolean(),
  includes: z
    .array(z.object({ text: text("An included item", 160), isUpgrade: z.boolean() }))
    .max(20, "A package can list at most 20 included items."),
});

const lessonClassInputSchema = z.object({
  licence: z.enum(LICENCES),
  heading: text("A lesson heading", 80),
  audience: text("Who a lesson is for", 200),
  blurb: text("A lesson description", 400),
  hourlyPrice: price("an hourly lesson"),
  skills: z
    .array(text("A skill", 80))
    .min(1, "Each lesson needs at least one skill.")
    .max(12, "A lesson can list at most 12 skills."),
  packages: z
    .array(z.object({ hours: hours("a road-test package"), price: price("a road-test package") }))
    .min(1, "Each lesson needs at least one road-test package.")
    .max(20, "A lesson can have at most 20 road-test packages."),
});

export const saveCourseCatalogSchema = z
  .object({
    tiers: z.array(tierInputSchema),
    lessonClasses: z.array(lessonClassInputSchema),
  })
  .superRefine(refineCatalog);

export type SaveCourseCatalogInput = z.infer<typeof saveCourseCatalogSchema>;

/** 550 → "$550", 55.5 → "$55.50". */
export function formatPrice(value: number): string {
  return Number.isInteger(value) ? `$${value}` : `$${value.toFixed(2)}`;
}

/**
 * "$550" → 550, for filling the form from a stored or configured catalogue.
 * Null for anything that is not a plain amount, such as a placeholder
 * sentinel, so the form shows an empty box rather than a made-up number.
 */
export function parsePrice(value: string): number | null {
  const match = /^\$?\s*(\d+(?:\.\d{1,2})?)$/.exec(value.trim());
  return match ? Number(match[1]) : null;
}

/**
 * The form's input as the catalogue the site renders.
 *
 * The gauge is not on the form (its speeds are Ontario's limits, not a
 * business decision), so it is carried over from config by licence. Lesson
 * packages are sorted by hours, so the cards read in order however the rows
 * were typed.
 */
export function toCatalog(input: SaveCourseCatalogInput): CourseCatalog {
  return {
    tiers: input.tiers.map((tier) => ({
      tier: tier.tier,
      name: tier.name,
      description: tier.description,
      price: formatPrice(tier.price),
      inCarHours: tier.inCarHours,
      roadTestVehicle: tier.roadTestVehicle,
      includes: tier.includes,
    })),
    lessonClasses: input.lessonClasses.map((lesson) => {
      const configured = lessonClasses.find((entry) => entry.licence === lesson.licence);
      return {
        licence: lesson.licence,
        heading: lesson.heading,
        blurb: lesson.blurb,
        audience: lesson.audience,
        hourlyPrice: formatPrice(lesson.hourlyPrice),
        skills: lesson.skills,
        // Present by construction: the refinement admits only G2 and G, and
        // config defines both. The fallback keeps the type honest.
        gauge: configured?.gauge ?? { label: "City streets", speedKmh: 50 },
        packages: [...lesson.packages]
          .sort((a, b) => a.hours - b.hours)
          .map((pack) => ({ hours: pack.hours, price: formatPrice(pack.price) })),
      };
    }),
  };
}
