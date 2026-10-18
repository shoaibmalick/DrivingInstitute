import { z } from "zod";

import { isPlaceholder, PLACEHOLDER_PREFIX } from "@/lib/placeholder-guard";

/**
 * The three BDE package tiers.
 *
 * Structure is an agency decision and lives in config, like `services` and the
 * curated testimonials. The test is who owns the decision: how many in-car
 * hours a tier includes is a product design made once, where a student's
 * enrolment is a database row.
 *
 * **These are the defaults, not necessarily what the site shows.** Staff edit
 * tiers and prices at /dashboard/courses, which stores a whole-catalogue
 * override (the CourseCatalog row). Pages read through `getCourseCatalog` in
 * features/course-catalog, which returns this file until the first save and
 * again after "Reset to defaults". Read the live values there, never by
 * importing `packageTiers` into a page. `BDE_CORE` is not editable: it is the
 * MTO's, not Northline's.
 *
 * ## The shared core is still stated once, above the table
 *
 * Ontario's MTO fixes BDE at forty hours: 20 online or in class, 10 homework,
 * 10 in-car. Every approved school in the province teaches the identical core.
 *
 * The client's own list repeats that core in all three tiers, and the cards do
 * now print it — a customer reading one card should see everything they get
 * without cross-referencing. But BDE_CORE still renders once above the row, and
 * the items that genuinely differ are marked `isUpgrade` so they can be
 * emphasised. Otherwise three columns of near-identical bullets ask the reader
 * to spot the difference by diffing, which is exactly the work a pricing table
 * exists to do for them.
 */

const packageInclusionSchema = z.object({
  text: z.string().min(1),
  /**
   * True when this line is what the tier adds over the one below it.
   *
   * Drives emphasis in the card. It is data rather than styling because which
   * item is the upgrade is a fact about the product, not a decision the
   * component should be making from string matching.
   */
  isUpgrade: z.boolean().default(false),
});

export const packageTierSchema = z.object({
  /** Stored on the enrolment enquiry, so it must match the Prisma enum. */
  tier: z.enum(["SILVER", "GOLD", "PLATINUM"]),
  name: z.string().min(1),
  description: z.string().min(1),
  /**
   * Total in-car hours, INCLUDING the 10 the MTO mandates.
   *
   * A number rather than a string because this one genuinely is a quantity:
   * the tiers are ordered by it and the comparison reads better when the shared
   * 10 and the tier's extra are derived rather than typed twice.
   */
  inCarHours: z.number().int().positive().nullable(),
  /** Use of a Northline vehicle for the road test. Null while unconfirmed. */
  roadTestVehicle: z.boolean().nullable(),
  /**
   * Per student, as a display string rather than a number.
   *
   * A string because it is copy, not arithmetic: "from $650" and "$650" say
   * different things to a customer and neither is added up anywhere.
   */
  price: z.string().min(1),
  /** Everything the tier includes, in the order a customer should read it. */
  includes: z.array(packageInclusionSchema),
});

export type PackageTier = z.infer<typeof packageTierSchema>;
export type PackageInclusion = z.infer<typeof packageInclusionSchema>;

/**
 * The MTO-mandated core, identical in all three tiers.
 *
 * One constant because spelling it out at three call sites is how the fourth
 * gets forgotten.
 */
export const BDE_CORE = {
  onlineHours: 20,
  homeworkHours: 10,
  inCarHours: 10,
  totalHours: 40,
  /** An MTO requirement, not a Northline policy. Worth stating on the site. */
  completionWindowMonths: 12,
  /** Regulatory fact: BDE graduates may sit the G2 test at 8 months, not 12. */
  g2EligibilityMonths: 8,
} as const;

/**
 * How tax is shown beside every price.
 *
 * **HST, not GST.** The client's brief said "+ GST", copied from a competitor
 * page that says GST while charging 13%. Ontario has had a harmonised sales tax
 * since 2010; 13% *is* the HST, and there is no 13% GST. Publishing "+ GST" on
 * a $550 course would misstate the tax on every price on the site.
 *
 * One constant so the three tiers cannot drift apart, and so changing how tax
 * is presented — plus-tax versus tax-included — is one edit.
 */
export const TAX_NOTE = "+ HST";

/**
 * The line describing use of a school car on test day.
 *
 * **Deliberately does not name a test centre.** The client's brief said "Car
 * Rental For Road Test In Oshawa", which is the competitor's centre: Oshawa is
 * in Durham, and Northline operates from North York. Naming the wrong town is a
 * factual claim about where this business takes its students.
 *
 * This wording is true wherever the test is booked. Naming the real centre
 * would be better — it is what a local searcher types — so replace this once
 * the client confirms which DriveTest centres they serve.
 */
const ROAD_TEST_VEHICLE = "Use of our car for your road test";

/** Written once; it appears in all three tiers. */
const CORE_INCLUSIONS: PackageInclusion[] = [
  { text: `${BDE_CORE.onlineHours} hours of instruction, online or in class`, isUpgrade: false },
  { text: `${BDE_CORE.homeworkHours} hours of structured homework`, isUpgrade: false },
  { text: `${BDE_CORE.inCarHours} hours of one-on-one in-car lessons`, isUpgrade: false },
  { text: "Pickup and drop-off for in-car lessons", isUpgrade: false },
  { text: "Course completion filed with the MTO", isUpgrade: false },
  { text: "May qualify you for an insurance discount", isUpgrade: false },
];

export const packageTiers = z.array(packageTierSchema).parse([
  {
    tier: "SILVER",
    name: "Silver",
    description:
      "The complete MTO-approved course: everything you need to be certified and eligible for your G2 road test.",
    inCarHours: BDE_CORE.inCarHours,
    roadTestVehicle: false,
    price: "$550.00",
    includes: CORE_INCLUSIONS,
  },
  {
    tier: "GOLD",
    name: "Gold",
    description:
      "The full course with added road-test support, so the day of the test is one less thing to arrange.",
    inCarHours: BDE_CORE.inCarHours,
    roadTestVehicle: true,
    price: "$700.00",
    includes: [...CORE_INCLUSIONS, { text: ROAD_TEST_VEHICLE, isUpgrade: true }],
  },
  {
    tier: "PLATINUM",
    name: "Platinum",
    description: "The most time behind the wheel, for students who want to be thoroughly ready.",
    inCarHours: BDE_CORE.inCarHours + 2,
    roadTestVehicle: true,
    price: "$760.00",
    includes: [
      ...CORE_INCLUSIONS,
      { text: ROAD_TEST_VEHICLE, isUpgrade: false },
      { text: "2 extra hours of in-car instruction", isUpgrade: true },
    ],
  },
]);

/**
 * True once a tier has a real price, so a card can hide the line rather than
 * printing a sentinel at a customer.
 *
 * All three are priced now. Kept because the mechanism is what lets a future
 * tier — or a repriced one mid-revision — sit in this file safely rather than
 * being commented out.
 */
export function hasPrice(pack: PackageTier): boolean {
  return !isPlaceholder(pack.price);
}

/** How many in-car hours a tier adds beyond the mandated ten. */
export function extraInCarHours(pack: PackageTier): number | null {
  if (pack.inCarHours === null) return null;
  return pack.inCarHours - BDE_CORE.inCarHours;
}

/** Kept exported so a re-priced tier can be held back the same way. */
export const PACKAGE_PRICE_SENTINEL = `${PLACEHOLDER_PREFIX}_VERIFIED_PACKAGE_PRICE`;
