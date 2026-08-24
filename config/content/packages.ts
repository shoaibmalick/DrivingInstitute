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
 * If MegaCity later wants to edit tiers without a redeploy, the upgrade path is
 * the one TeamMember took in the kit — a table seeded from this file on first
 * read. Do not widen it before then.
 *
 * ## Why the shared core is not in the tier data
 *
 * Ontario's MTO fixes BDE at forty hours: 20 online or in-class, 10 homework,
 * 10 in-car. Every approved school in the province teaches the identical core,
 * so it cannot honestly be a point of difference between tiers. It is stated
 * once, above the comparison, as BDE_CORE below — repeating it per column would
 * present a regulatory constant as though MegaCity chose it.
 *
 * ## Why the prices are sentinels
 *
 * The client has not set them. Competitor pricing is recorded in Content.md
 * Part B as market research, and it must not leak in here: what a competitor
 * charges is not what MegaCity charges, and publishing a borrowed number would
 * commit this business to terms it has not agreed. The sentinels block a public
 * build until real numbers arrive — see lib/placeholder-guard.ts.
 */

const packageTierSchema = z.object({
  /** Stored on the enrolment enquiry, so it must match the Prisma enum. */
  tier: z.enum(["SILVER", "GOLD", "PLATINUM"]),
  name: z.string().min(1),
  description: z.string().min(1),
  /**
   * Total in-car hours, INCLUDING the 10 the MTO mandates.
   *
   * A number rather than a string because this one genuinely is a quantity:
   * the tiers are ordered by it and the comparison table reads better when the
   * shared 10 and the tier's extra are derived rather than typed twice.
   *
   * Null while unknown. Not zero — zero is a real answer that happens to be
   * wrong, and it would render as "0 hours in-car" on a course whose whole
   * point is in-car time.
   */
  inCarHours: z.number().int().positive().nullable(),
  /** Use of a MegaCity vehicle for the road test. Null while unconfirmed. */
  roadTestVehicle: z.boolean().nullable(),
  /**
   * Per student, as a display string rather than a number.
   *
   * A string because it is copy, not arithmetic: "from $650" and "$650" say
   * different things to a customer and neither is added up anywhere. Whether
   * the figure is shown tax-included or plus HST is still open — see
   * specification.md §6.3.
   */
  price: z.string().min(1),
});

export type PackageTier = z.infer<typeof packageTierSchema>;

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
  /** An MTO requirement, not a MegaCity policy. Worth stating on the site. */
  completionWindowMonths: 12,
  /** Regulatory fact: BDE graduates may sit the G2 test at 8 months, not 12. */
  g2EligibilityMonths: 8,
} as const;

export const packageTiers = z.array(packageTierSchema).parse([
  {
    tier: "SILVER",
    name: "Silver",
    description:
      "The complete MTO-approved course: everything you need to be certified and eligible for your G2 road test.",
    inCarHours: null,
    roadTestVehicle: null,
    price: `${PLACEHOLDER_PREFIX}_VERIFIED_PACKAGE_PRICE`,
  },
  {
    tier: "GOLD",
    name: "Gold",
    description:
      "The full course with added road-test support, so the day of the test is one less thing to arrange.",
    inCarHours: null,
    roadTestVehicle: null,
    price: `${PLACEHOLDER_PREFIX}_VERIFIED_PACKAGE_PRICE`,
  },
  {
    tier: "PLATINUM",
    name: "Platinum",
    description: "The most time behind the wheel, for students who want to be thoroughly ready.",
    inCarHours: null,
    roadTestVehicle: null,
    price: `${PLACEHOLDER_PREFIX}_VERIFIED_PACKAGE_PRICE`,
  },
]);

/**
 * True once a tier has a real price, so a card can hide the line rather than
 * printing a sentinel at a customer.
 *
 * The guard only *throws* on a public deploy; locally and in CI the sentinel
 * would otherwise render. This is what keeps the page reviewable while the
 * numbers are still being gathered.
 */
export function hasPrice(pack: PackageTier): boolean {
  return !isPlaceholder(pack.price);
}

/** How many in-car hours a tier adds beyond the mandated ten. */
export function extraInCarHours(pack: PackageTier): number | null {
  if (pack.inCarHours === null) return null;
  return pack.inCarHours - BDE_CORE.inCarHours;
}
