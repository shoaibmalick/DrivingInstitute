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
export {
  EnrolmentForm,
  LESSON_PREFIX,
  PACKAGE_PREFIX,
  type InterestOption,
} from "./components/enrolment-form";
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
