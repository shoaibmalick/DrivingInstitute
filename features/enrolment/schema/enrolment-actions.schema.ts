import { z } from "zod";

/**
 * Admin-action boundaries.
 *
 * Separate from the public enquiry schema because these validate what a
 * logged-in member of staff sends, not what a visitor does — different inputs,
 * different rules, and keeping them apart stops a public field accidentally
 * becoming settable by widening an admin schema.
 */

/** Where an enquiry can be moved to. Mirrors the Prisma enum. */
export const ENROLMENT_STATUSES = ["NEW", "CONTACTED", "ENROLLED", "CLOSED"] as const;

export const enrolmentIdSchema = z.object({
  enquiryId: z.string().min(1),
});

export const setEnrolmentStatusSchema = z.object({
  enquiryId: z.string().min(1),
  status: z.enum(ENROLMENT_STATUSES),
});

export type SetEnrolmentStatusInput = z.infer<typeof setEnrolmentStatusSchema>;

/**
 * Dashboard filters, parsed from the query string.
 *
 * Every field optional and unknown values dropped rather than rejected: a
 * hand-edited or stale URL should show an unfiltered list, not an error page.
 */
export const enrolmentFiltersSchema = z.object({
  status: z.enum(ENROLMENT_STATUSES).optional().catch(undefined),
  packageTier: z.enum(["SILVER", "GOLD", "PLATINUM"]).optional().catch(undefined),
  name: z.string().trim().max(200).optional().catch(undefined),
  email: z.string().trim().max(200).optional().catch(undefined),
  phone: z.string().trim().max(50).optional().catch(undefined),
});

export type EnrolmentFilterValues = z.infer<typeof enrolmentFiltersSchema>;

export function parseEnrolmentFilters(
  params: Record<string, string | string[] | undefined>,
): EnrolmentFilterValues {
  const single = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  return enrolmentFiltersSchema.parse({
    status: single(params.status),
    packageTier: single(params.packageTier),
    name: single(params.name),
    email: single(params.email),
    phone: single(params.phone),
  });
}

export function hasEnrolmentFilters(filters: EnrolmentFilterValues): boolean {
  return Object.values(filters).some((value) => value !== undefined && value !== "");
}
