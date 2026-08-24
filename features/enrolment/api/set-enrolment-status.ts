"use server";

import { requireAdmin } from "@/lib/auth-guards";
import {
  EnrolmentEnquiryNotFoundError,
  enrolmentEnquiryService,
} from "@/server/services/enrolmentEnquiryService";

import { setEnrolmentStatusSchema } from "../schema/enrolment-actions.schema";

export type EnrolmentActionResult = { ok: true; message: string } | { ok: false; error: string };

const STATUS_MESSAGE: Record<string, string> = {
  NEW: "Moved back to new.",
  CONTACTED: "Marked as contacted.",
  ENROLLED: "Marked as enrolled.",
  CLOSED: "Closed.",
};

/**
 * Move an enquiry along the pipeline.
 *
 * `requireAdmin` is called inside the action rather than relied on from
 * proxy.ts. Route protection covers page navigation and same-path Server Action
 * calls, but the action itself is the last line of defence if that ever
 * changes — and this one mutates.
 *
 * Returns a result rather than throwing, so the dashboard can show what
 * happened instead of an error boundary.
 */
export async function setEnrolmentStatusAction(input: unknown): Promise<EnrolmentActionResult> {
  await requireAdmin();

  const parsed = setEnrolmentStatusSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "That enquiry reference isn't valid." };
  }

  try {
    await enrolmentEnquiryService.setStatus(parsed.data.enquiryId, parsed.data.status);
  } catch (error) {
    if (error instanceof EnrolmentEnquiryNotFoundError) {
      return { ok: false, error: "That enquiry no longer exists — this list is out of date." };
    }
    throw error;
  }

  return { ok: true, message: STATUS_MESSAGE[parsed.data.status] ?? "Updated." };
}
