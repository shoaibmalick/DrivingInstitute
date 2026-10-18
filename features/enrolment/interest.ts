/**
 * The one field that carries "what are you interested in".
 *
 * The enquiry schema has two mutually exclusive fields — `packageTier` and
 * `serviceSlug` — and the form has one `<select>`, because picking two things
 * from one select is unrepresentable. These prefixes are how a single option
 * value says which of the two it means; `toEnquiry` in the form component
 * splits it back apart, and the server re-validates either way.
 *
 * ## Why this is its own module, with no "use client"
 *
 * These constants used to live in `components/enrolment-form.tsx`, which is a
 * client component, and `app/book/page.tsx` — a Server Component — imported
 * them from the barrel to build the option list.
 *
 * That is broken, and it is broken only in a production build, which is the
 * worst place for it to be. **Every export of a `"use client"` module becomes a
 * client-reference proxy when a Server Component imports it.** Next has no way
 * to know that a particular export happens to be a string rather than a
 * component, so it wraps them all the same way. Interpolating one then
 * stringifies the proxy's throwing stub, and every option value on the page
 * came out as:
 *
 *     function(){throw Error("Attempted to call PACKAGE_PREFIX() from the
 *     server but PACKAGE_PREFIX is on the client...")}SILVER
 *
 * The select rendered correct labels, so the page looked completely normal.
 * Submitting posted that string as `serviceSlug`, the API answered 400 "That
 * lesson type is not available", and **no enquiry could be submitted at all**.
 *
 * A module with no directive is shared: the server imports the real strings,
 * the client bundles them as values. Keep it that way — adding "use client"
 * here, or moving these back into the form, reintroduces the bug silently.
 *
 * `interest.test.ts` pins the invariant.
 */

export const PACKAGE_PREFIX = "package:";
export const LESSON_PREFIX = "lesson:";

/** One entry in the "what are you interested in" select. */
export type InterestOption = {
  value: string;
  label: string;
  group: "package" | "lesson";
};

/** The editor's own ceiling on hours in a road-test package. */
const MAX_REQUESTED_HOURS = 100;

/**
 * The notes prefill for `/book?lesson=…&hours=N`, from the homepage hours
 * planner and the road-test package cards.
 *
 * Accepted only as a whole number from 1 to 100 and only alongside a lesson;
 * the form gets a sentence built from the number, never the raw parameter.
 */
export function initialNotesFor(
  lesson: string | undefined,
  hours: string | undefined,
): string | undefined {
  if (!lesson || hours === undefined || !/^\d{1,3}$/.test(hours)) return undefined;
  const count = Number(hours);
  if (count < 1 || count > MAX_REQUESTED_HOURS) return undefined;
  return `I'd like ${count} hour${count === 1 ? "" : "s"} of lessons.`;
}
