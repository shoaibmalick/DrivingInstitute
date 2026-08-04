"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { reviewService } from "@/server/services/reviewService";

export async function approveReviewAction(reviewId: string) {
  await requireAdmin();

  await reviewService.approveReview(reviewId);
}

export async function rejectReviewAction(reviewId: string) {
  await requireAdmin();

  await reviewService.rejectReview(reviewId);
}
