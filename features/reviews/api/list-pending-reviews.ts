import { reviewService } from "@/server/services/reviewService";

export async function listPendingReviews() {
  return reviewService.listPending();
}
