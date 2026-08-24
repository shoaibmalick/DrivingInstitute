import { NextResponse } from "next/server";

import { createEnrolmentEnquirySchema, submitEnrolmentEnquiry } from "@/features/enrolment";
import { guardPublicPost, validationError } from "@/lib/api-guards";
import { isLikelyBot, stripHoneypot } from "@/lib/honeypot";

/**
 * The public enrolment enquiry endpoint.
 *
 * Rate-limited a little tighter than the contact form: a genuine student sends
 * one of these, occasionally two if they change their mind about a package.
 */
export async function POST(request: Request) {
  const guard = await guardPublicPost(request, { limitKey: "enrolment", max: 5 });
  if (!guard.ok) return guard.response;

  const parsed = createEnrolmentEnquirySchema.safeParse(guard.body);
  if (!parsed.success) {
    return validationError("Invalid enquiry details.", parsed.error);
  }

  // Filled honeypot: answer exactly as if it had worked, and write nothing. A
  // 400 here would tell the operator which request gave them away.
  if (isLikelyBot(parsed.data)) {
    return NextResponse.json({ enquiry: null }, { status: 201 });
  }

  const enquiry = await submitEnrolmentEnquiry(stripHoneypot(parsed.data));
  return NextResponse.json({ enquiry }, { status: 201 });
}
