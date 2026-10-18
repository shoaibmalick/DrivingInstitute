/**
 * The enrolment feature's public surface.
 *
 * Everything outside this slice imports from here, never from a path inside it
 * — the kit's no-deep-imports rule. It is what lets the internals move without
 * breaking the pages that use them.
 */
export { listEnrolmentEnquiries } from "./api/list-enrolment-enquiries";
export { setEnrolmentStatusAction, type EnrolmentActionResult } from "./api/set-enrolment-status";
export { submitEnrolmentEnquiry } from "./api/submit-enrolment-enquiry";
export { EnrolmentForm } from "./components/enrolment-form";
// From interest.ts, not the form: a Server Component builds the option list,
// and a value imported out of a "use client" module reaches it as a throwing
// proxy rather than a string. See the note in that file.
export { initialNotesFor, LESSON_PREFIX, PACKAGE_PREFIX, type InterestOption } from "./interest";
export { EnrolmentList, type EnrolmentRow } from "./components/enrolment-list";
export {
  ENROLMENT_STATUSES,
  hasEnrolmentFilters,
  parseEnrolmentFilters,
  type EnrolmentFilterValues,
} from "./schema/enrolment-actions.schema";
export {
  createEnrolmentEnquirySchema,
  MAX_START_DATE_MONTHS,
  PACKAGE_TIERS,
  type CreateEnrolmentEnquiryInput,
} from "./schema/enrolment-enquiry.schema";
