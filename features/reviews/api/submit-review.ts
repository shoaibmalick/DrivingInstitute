import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { reviewService } from "@/server/services/reviewService";
import type { CreateReviewInput } from "../schema/review.schema";

export async function submitReview(input: CreateReviewInput) {
  const review = await reviewService.createReview(input);

  await sendEmail({
    to: siteConfig.business.email,
    subject: `New review awaiting approval from ${input.authorName}`,
    html: `<p>${input.rating}/5 — "${input.comment}"</p><p>Approve or reject it from the dashboard.</p>`,
  });

  return review;
}
