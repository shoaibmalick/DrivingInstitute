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

const lessonClassSchema = z.object({
  /** The licence being worked towards. Also the anchor id. */
  licence: z.enum(["G2", "G"]),
  heading: z.string().min(1),
  blurb: z.string().min(1),
  /** What a single lesson costs on its own, with no road test attached. */
  hourlyPrice: z.string().min(1),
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
