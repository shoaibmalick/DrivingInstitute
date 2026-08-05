import { notFound } from "next/navigation";
import { approveReviewAction, listPendingReviews, rejectReviewAction } from "@/features/reviews";
import { isFeatureEnabled } from "@/lib/features";

export const dynamic = "force-dynamic";

export default async function ReviewsModerationPage() {
  if (!isFeatureEnabled("reviews")) {
    notFound();
  }

  const { reviews, total } = await listPendingReviews();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Reviews awaiting approval
        </h1>
        {total > reviews.length && (
          // The list is capped so a spam flood can't make this page unloadable.
          // Say so rather than silently truncating.
          <p className="text-muted-foreground mt-1 text-sm">
            Showing the {reviews.length} oldest of {total} waiting. Moderate these and reload to see
            more.
          </p>
        )}
      </div>
      <div className="flex flex-col gap-3">
        {reviews.length === 0 && (
          <p className="text-muted-foreground text-sm">Nothing to moderate.</p>
        )}
        {reviews.map((review) => (
          <div
            key={review.id}
            className="border-border flex items-center justify-between rounded-lg border p-4 text-sm"
          >
            <div>
              <p className="text-foreground font-medium">
                {review.authorName} · {"★".repeat(review.rating)}
              </p>
              <p className="text-muted-foreground">{review.comment}</p>
            </div>
            <div className="flex gap-3">
              <form
                action={async () => {
                  "use server";
                  await approveReviewAction(review.id);
                }}
              >
                <button type="submit" className="text-foreground text-sm underline">
                  Approve
                </button>
              </form>
              <form
                action={async () => {
                  "use server";
                  await rejectReviewAction(review.id);
                }}
              >
                <button type="submit" className="text-destructive text-sm underline">
                  Reject
                </button>
              </form>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
