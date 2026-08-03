"use server";

import { auth } from "@/auth";
import { reviewService } from "@/server/services/reviewService";

export async function approveReviewAction(reviewId: string) {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await reviewService.approveReview(reviewId);
}

export async function rejectReviewAction(reviewId: string) {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await reviewService.rejectReview(reviewId);
}
