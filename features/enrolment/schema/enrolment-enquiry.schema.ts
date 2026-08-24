import { z } from "zod";

import { services } from "@/config/content/services";
import { honeypotField } from "@/lib/honeypot";
import { requiredPhoneSchema } from "@/lib/phone";

/**
 * The enrolment enquiry boundary.
 *
 * This is MegaCity's "book a lesson" form, and it is an enquiry rather than a
 * booking on purpose. There are no published appointment times to take: the
 * school arranges lessons by phone once it knows what the student wants and
 * roughly when. A form that submitted a confirmed slot would be promising a
 * time nobody had checked.
 *
 * See specification.md §8 for why this is not the kit's booking feature.
 */

/** Mirrors the Prisma enum and config/content/packages.ts. */
export const PACKAGE_TIERS = ["SILVER", "GOLD", "PLATINUM"] as const;

/** Slugs the form may reference, derived from config so the two cannot drift. */
const SERVICE_SLUGS = services.map((service) => service.slug);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * The client confirmed a one-year booking horizon. It is also the Ministry's
 * completion window for BDE, so a start date beyond it would leave a student
 * unable to finish the course they are enrolling on.
 */
export const MAX_START_DATE_MONTHS = 12;

/**
 * Today in the business's timezone, as YYYY-MM-DD.
 *
 * Compared as date strings rather than Date objects, deliberately. The input is
 * a calendar day with no time and no zone; turning it into an instant to
 * compare it invites exactly the off-by-one-day bug this avoids — "today" in
 * Toronto is still yesterday in UTC for five hours every evening, so a student
 * picking today at 8pm would be told the date is in the past.
 */
function todayInToronto(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function maxStartDate(): string {
  const now = new Date();
  const limit = new Date(now);
  limit.setUTCMonth(limit.getUTCMonth() + MAX_START_DATE_MONTHS);
  return limit.toISOString().slice(0, 10);
}

export const createEnrolmentEnquirySchema = z
  .object({
    name: z.string().trim().min(1, "Your name, please").max(200),
    /*
     * Trim, then validate, then lower-case — in that order, and the order is
     * the point.
     *
     * `z.email()` runs its pattern before any transform attached after it, so
     * validating first rejects " jane@example.com " outright: the address is
     * perfectly good and the visitor is told it is invalid. A trailing space is
     * what autofill and copy-paste from an email client both produce, so this
     * is the common case, not an edge one.
     *
     * Lower-casing last means the service, the [email] index and any later
     * history lookup all agree on what this student's address is.
     */
    email: z
      .string()
      .trim()
      .pipe(z.email("A valid email, so we can reply"))
      .transform((value) => value.toLowerCase()),
    /**
     * Required, unlike the kit's contact form where phone is optional.
     *
     * Everything about this flow assumes a call back: the start date is
     * arranged on the phone, and pickup is priced on the phone. An enquiry with
     * no number is one the school cannot act on.
     */
    phone: requiredPhoneSchema,

    /** A BDE package, if that is what they are after. */
    packageTier: z.enum(PACKAGE_TIERS).optional(),
    /** Or an hourly lesson type. Validated against config, not free text. */
    serviceSlug: z.string().trim().optional(),

    /**
     * OPTIONAL — the central decision of this form.
     *
     * Most people enquiring have not settled on a date, and forcing one
     * produces a diary full of dates nobody means. Left blank, the school works
     * it out with them on the call.
     */
    /*
     * An untouched date input submits "", not `undefined`. That is somebody
     * declining to pick a date, not somebody picking a malformed one, so it
     * has to collapse to absent *before* the format check runs — a regex
     * applied first rejects the empty string and the form tells a visitor to
     * "use the date picker" for a field they deliberately left alone.
     *
     * transform-then-pipe rather than a union, which is the shape
     * `optionalPhoneSchema` in lib/phone.ts already uses for the same problem.
     */
    preferredStartDate: z
      .string()
      .optional()
      .transform((value) => (value === undefined || value.trim() === "" ? undefined : value.trim()))
      .pipe(z.string().regex(ISO_DATE, "Use the date picker").optional()),

    /**
     * Optional, and free text rather than a structured address.
     *
     * Pickup is included in every package but priced by location, so a postal
     * code or a neighbourhood turns the first call into a quote. Asking for a
     * full street address before anything is agreed would collect personal
     * information with no purpose yet.
     */
    pickupLocation: z.string().trim().max(200).optional(),

    notes: z.string().trim().max(4000).optional(),

    // Invisible spam trap — accepted, never stored. See lib/honeypot.ts.
    ...honeypotField,
  })
  .strict()
  .superRefine((value, ctx) => {
    /**
     * They have to be asking about *something*.
     *
     * Checked on the server as well as in the form because the form is a
     * convenience and anything can POST. An enquiry naming neither a package
     * nor a lesson gives staff nothing to call about.
     */
    if (!value.packageTier && !value.serviceSlug) {
      ctx.addIssue({
        code: "custom",
        path: ["packageTier"],
        message: "Choose a package or a lesson type.",
      });
    }

    /**
     * A package and an hourly lesson are different products. Accepting both
     * would leave staff guessing which one was meant, and the dashboard
     * displaying a contradiction.
     */
    if (value.packageTier && value.serviceSlug) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceSlug"],
        message: "Choose either a package or a single lesson, not both.",
      });
    }

    // Against config, so a renamed or removed service cannot be enquired about.
    if (value.serviceSlug && !SERVICE_SLUGS.includes(value.serviceSlug)) {
      ctx.addIssue({
        code: "custom",
        path: ["serviceSlug"],
        message: "That lesson type is not available.",
      });
    }

    if (value.preferredStartDate) {
      if (value.preferredStartDate < todayInToronto()) {
        ctx.addIssue({
          code: "custom",
          path: ["preferredStartDate"],
          message: "Pick a date in the future.",
        });
      } else if (value.preferredStartDate > maxStartDate()) {
        ctx.addIssue({
          code: "custom",
          path: ["preferredStartDate"],
          message: `We can only take start dates up to ${MAX_START_DATE_MONTHS} months ahead.`,
        });
      }
    }
  });

export type CreateEnrolmentEnquiryInput = z.infer<typeof createEnrolmentEnquirySchema>;
