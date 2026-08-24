import { requireAdmin } from "@/lib/auth-guards";
import {
  enrolmentEnquiryService,
  type EnrolmentFilters,
} from "@/server/services/enrolmentEnquiryService";

/**
 * Enrolment enquiries for the dashboard, narrowed by the active filters.
 *
 * Guarded even though it only reads. This is exported from the feature barrel,
 * so anything in the app can reach it, and it returns every student's name,
 * phone number, email address and pickup location — the most sensitive data
 * this site holds. proxy.ts covers the page it is called from today, but that
 * is a routing rule rather than a property of this function.
 */
export async function listEnrolmentEnquiries(filters: EnrolmentFilters = {}) {
  await requireAdmin();

  return enrolmentEnquiryService.list(filters);
}
