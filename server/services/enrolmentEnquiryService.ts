import type { Prisma } from "@/generated/prisma/client";
import type { EnrolmentStatus, PackageTier } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";

/**
 * Enrolment enquiries — MegaCity's booking pipeline.
 *
 * A qualified sales lead rather than a message: it carries a package choice, a
 * rough start date and a pickup location, all of which feed a quote and a
 * follow-up call. That is why it has a lifecycle instead of a handled flag.
 *
 * Client-owned. Nothing here is shared with the template, and no template file
 * was modified to make it work — see specification.md §8.2.
 */

/** Same cap the kit's other admin lists use; see leadService. */
const PAGE_SIZE = 100;

type NewEnrolmentEnquiry = {
  name: string;
  email: string;
  phone: string;
  packageTier?: PackageTier;
  serviceSlug?: string;
  preferredStartDate?: Date;
  pickupLocation?: string;
  notes?: string;
};

/**
 * The enquiry a dashboard action referred to is no longer in the table. The
 * same two-tabs case the kit's other services handle: the list is a snapshot.
 */
export class EnrolmentEnquiryNotFoundError extends Error {
  constructor(id: string) {
    super(`Enrolment enquiry ${id} not found`);
    this.name = "EnrolmentEnquiryNotFoundError";
  }
}

function isRecordNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}

/**
 * Columns named one by one, never `data: input`.
 *
 * The same mass-assignment rule leadService states, and `status` is the column
 * that makes it matter here: an enquiry arriving already ENROLLED would drop
 * straight out of the queue, and that student would never be called back.
 * It is absent below because it is not the client's to set — the same reason
 * `id`, `createdAt` and `updatedAt` are absent.
 *
 * Email is lower-cased here as well as at the Zod boundary. The boundary is the
 * first line of defence, not the only one, and the [email] index is only useful
 * if what goes in is consistently normalised.
 */
async function create(input: NewEnrolmentEnquiry) {
  return prisma.enrolmentEnquiry.create({
    data: {
      name: input.name,
      email: input.email.trim().toLowerCase(),
      phone: input.phone,
      packageTier: input.packageTier,
      serviceSlug: input.serviceSlug,
      preferredStartDate: input.preferredStartDate,
      pickupLocation: input.pickupLocation,
      notes: input.notes,
    },
  });
}

export type EnrolmentFilters = {
  status?: EnrolmentStatus;
  packageTier?: PackageTier;
  name?: string;
  email?: string;
  phone?: string;
};

/**
 * Exported so the combining rules can be unit-tested without a database.
 *
 * Every term is AND-ed: a name *and* a status means both, not either. That is
 * what a person filling in two boxes expects, and the opposite would make each
 * extra term widen the result instead of narrowing it.
 */
export function buildEnrolmentWhere(filters: EnrolmentFilters): Prisma.EnrolmentEnquiryWhereInput {
  const where: Prisma.EnrolmentEnquiryWhereInput = {};

  if (filters.status) where.status = filters.status;
  if (filters.packageTier) where.packageTier = filters.packageTier;

  // `contains` + insensitive compiles to ILIKE '%term%'. The leading wildcard
  // means no btree index can serve it; at this table's size a sequential scan
  // is the right trade, and it is the same one leadService makes.
  if (filters.name) where.name = { contains: filters.name, mode: "insensitive" };
  if (filters.email) where.email = { contains: filters.email, mode: "insensitive" };
  // Matches the number as it was typed — "(416) 249-3555" will not be found by
  // searching "4162493555". Normalising would need a functional index.
  if (filters.phone) where.phone = { contains: filters.phone, mode: "insensitive" };

  return where;
}

/**
 * Enquiries for the dashboard, narrowed by whatever filters are active.
 *
 * Two counts, and the distinction matters: `matching` is how many rows the
 * current filters select, `total` is how many exist at all. That is what lets
 * the page say "3 of 412 match" — with one number it could only say one or the
 * other, and either reading would be wrong half the time.
 */
async function list(filters: EnrolmentFilters = {}, limit: number = PAGE_SIZE) {
  const where = buildEnrolmentWhere(filters);

  // id breaks the tie so the order is stable: createdAt is timestamp(3), and
  // two enquiries submitted in the same millisecond would otherwise reshuffle
  // between page loads. This fixes determinism, not chronology.
  const [enquiries, matching, total] = await Promise.all([
    prisma.enrolmentEnquiry.findMany({
      where,
      take: limit,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.enrolmentEnquiry.count({ where }),
    prisma.enrolmentEnquiry.count(),
  ]);

  return { enquiries, matching, total };
}

/**
 * One enquiry, or null.
 *
 * Exists so any admin flow that emails a student reads the address from the
 * record rather than accepting one from the browser — the kit's rule about
 * never adding a recipient field to an admin send.
 */
function getById(id: string) {
  return prisma.enrolmentEnquiry.findUnique({ where: { id } });
}

/** How many enquiries are still waiting to be called. Drives the dashboard tile. */
function countNew() {
  return prisma.enrolmentEnquiry.count({ where: { status: "NEW" } });
}

async function setStatus(id: string, status: EnrolmentStatus) {
  try {
    return await prisma.enrolmentEnquiry.update({ where: { id }, data: { status } });
  } catch (error) {
    if (isRecordNotFound(error)) throw new EnrolmentEnquiryNotFoundError(id);
    throw error;
  }
}

export const enrolmentEnquiryService = {
  create,
  getById,
  list,
  countNew,
  setStatus,
};
