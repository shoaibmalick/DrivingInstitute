import { z } from "zod";

/**
 * Private G2 and G lessons: the hourly rate, and the road-test packages.
 *
 * ## Why the "lessons only" row is not in the packages list
 *
 * The client's brief lists seven lines per licence class, and the first —
 * "1 hour lesson, lessons only, no road test" — is a different kind of thing
 * from the six after it. It is the hourly rate: what an hour costs when you
 * just want an hour. The rest are packages that bundle lesson time with use of
 * a school car on test day, which is why one hour plus the road test is $205
 * and one hour alone is $55.
 *
 * Rendering all seven as identical cards would invite the reader to compare
 * $55 against $205 as though they were the same product with a wild markup.
 * The hourly rate leads, and the packages follow.
 *
 * ## Defaults, overridable from the dashboard
 *
 * Like ./packages.ts, this is what the site shows until staff save their own
 * prices at /dashboard/courses. Pages read `getCourseCatalog` in
 * features/course-catalog, never `lessonClasses` directly.
 *
 * ## On tax
 *
 * These are quoted **tax included**, where the BDE packages in ./packages.ts
 * are quoted **plus HST**. Both come from the client's brief and both are
 * reproduced faithfully, but a customer pricing a course against a few lessons
 * is being asked to compare two different conventions on one site. Raised with
 * the client; if they want one convention throughout, this constant and
 * `TAX_NOTE` in ./packages.ts are the two places to change.
 */

const lessonPackageSchema = z.object({
  /** Lesson hours included, alongside use of the car for the road test. */
  hours: z.number().int().positive(),
  /** Display string, tax included. Copy rather than arithmetic — see packages.ts. */
  price: z.string().min(1),
});

export const lessonClassSchema = z.object({
  /** The licence being worked towards. Also the anchor id. */
  licence: z.enum(["G2", "G"]),
  heading: z.string().min(1),
  blurb: z.string().min(1),
  /** What a single lesson costs on its own, with no road test attached. */
  hourlyPrice: z.string().min(1),
  /**
   * Who the lesson is for, in one sentence. The homepage card shows this above
   * the skills checklist instead of `blurb`, which names the same skills and
   * would say everything twice.
   */
  audience: z.string().min(1),
  /**
   * What a lesson works on, one item per line of the homepage checklist. The
   * same content as `blurb`, split out so it can be listed rather than read as
   * a sentence. Keep the two in step.
   */
  skills: z.array(z.string().min(1)).min(1),
  /**
   * Where the lesson drives, shown as the homepage speedometer.
   *
   * The speeds are Ontario's default limits: 50 km/h in towns and cities, 100
   * on a 400-series highway. They describe the kind of road the lesson is on,
   * not a promise about how fast anyone goes, and the label always says it in
   * words beside the dial.
   */
  gauge: z.object({
    label: z.string().min(1),
    speedKmh: z.number().int().positive(),
  }),
  packages: z.array(lessonPackageSchema).min(1),
});

export type LessonClass = z.infer<typeof lessonClassSchema>;
export type LessonPackage = z.infer<typeof lessonPackageSchema>;

/** Shown once beside the prices rather than repeated on every card. */
export const LESSON_TAX_NOTE = "All lesson prices include tax.";

export const lessonClasses = z.array(lessonClassSchema).parse([
  {
    licence: "G2",
    heading: "Private G2 lessons",
    blurb:
      "For G1 holders working towards the G2 road test. Lane control, intersections, parallel and reverse parking, lane changes, and confident decisions in real traffic.",
    hourlyPrice: "$55",
    audience: "For G1 holders working towards the G2 road test.",
    skills: [
      "Lane control",
      "Intersections",
      "Parallel and reverse parking",
      "Lane changes",
      "Confident decisions in real traffic",
    ],
    gauge: { label: "City streets", speedKmh: 50 },
    packages: [
      { hours: 1, price: "$205" },
      { hours: 2, price: "$250" },
      { hours: 3, price: "$295" },
      { hours: 4, price: "$340" },
      { hours: 5, price: "$385" },
      { hours: 10, price: "$610" },
    ],
  },
  {
    licence: "G",
    heading: "Private G lessons",
    blurb:
      "For the full G road test. Highway entries and exits, merging, lane discipline, and holding safe habits at speed.",
    hourlyPrice: "$60",
    audience: "For G2 holders working towards the full G road test.",
    skills: ["Highway entries and exits", "Merging", "Lane discipline", "Safe habits at speed"],
    gauge: { label: "Highway", speedKmh: 100 },
    packages: [
      { hours: 1, price: "$215" },
      { hours: 2, price: "$265" },
      { hours: 3, price: "$315" },
      { hours: 4, price: "$365" },
      { hours: 5, price: "$415" },
      { hours: 10, price: "$655" },
    ],
  },
]);

/**
 * The best-value package in a list, by cost per lesson hour.
 *
 * Marked rather than asserted: the competitor badges its three-hour option
 * "Most Popular", and popularity is a claim about Northline's own sales that
 * nobody here can make. Cost per hour is arithmetic on published numbers, so it
 * is true by construction and stays true if the prices change.
 *
 * Returns the hours value, not an index, so a reordered list cannot silently
 * move the badge to the wrong card.
 */
export function bestValueHours(packages: LessonPackage[]): number | null {
  let best: { hours: number; perHour: number } | null = null;

  for (const pack of packages) {
    const amount = Number(pack.price.replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(amount) || amount <= 0) continue;

    const perHour = amount / pack.hours;
    if (!best || perHour < best.perHour) best = { hours: pack.hours, perHour };
  }

  return best?.hours ?? null;
}
