import {
  EnrolmentList,
  hasEnrolmentFilters,
  listEnrolmentEnquiries,
  parseEnrolmentFilters,
  type EnrolmentRow,
} from "@/features/enrolment";
import { requireAdmin } from "@/lib/auth-guards";

// Reads live enquiry rows, so it must never be prerendered as static.
export const dynamic = "force-dynamic";

/**
 * Describes what is on screen, in every combination.
 *
 * Always rendered, never conditional — the same reasoning the leads page
 * records: a filter matching 3 of 412 that prints nothing gives no way to tell
 * whether it did anything.
 */
function summarise(shown: number, matching: number, total: number, filtered: boolean): string {
  const noun = (n: number) => (n === 1 ? "enquiry" : "enquiries");

  if (!filtered) {
    return matching > shown
      ? `Showing the ${shown} most recent of ${total} ${noun(total)}.`
      : `${total} ${noun(total)}.`;
  }
  if (matching > shown) {
    return `Showing the ${shown} most recent of ${matching} matching ${noun(matching)} (${total} in total).`;
  }
  return `${matching} of ${total} ${noun(total)} match these filters.`;
}

export default async function EnrolmentsPage({
  searchParams,
}: {
  // Next 16 made searchParams a Promise.
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // Middleware is a redirect convenience, not the gate — see the layout's note
  // on CVE-2025-29927. requireAdmin asserts role === "admin".
  await requireAdmin();

  const params = await searchParams;
  const filters = parseEnrolmentFilters(params);
  const filtered = hasEnrolmentFilters(filters);

  // Filtering happens in the query, not over rows already fetched: the list is
  // capped, so a client-side filter would only ever search the most recent
  // page and would silently fail to find an older enquiry.
  const { enquiries, matching, total } = await listEnrolmentEnquiries(filters);

  const rows: EnrolmentRow[] = enquiries.map((enquiry) => ({
    id: enquiry.id,
    name: enquiry.name,
    email: enquiry.email,
    phone: enquiry.phone,
    packageTier: enquiry.packageTier,
    serviceSlug: enquiry.serviceSlug,
    preferredStartDate: enquiry.preferredStartDate,
    pickupLocation: enquiry.pickupLocation,
    notes: enquiry.notes,
    status: enquiry.status,
    createdAt: enquiry.createdAt,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold">Enrolment enquiries</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {summarise(rows.length, matching, total, filtered)}
        </p>
      </div>

      <EnrolmentList enquiries={rows} />
    </div>
  );
}
