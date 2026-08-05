import { prisma } from "@/lib/prisma";

type CreateReviewInput = {
  authorName: string;
  rating: number;
  comment: string;
};

function createReview(input: CreateReviewInput) {
  return prisma.review.create({ data: input });
}

/**
 * Approved reviews for the public page.
 *
 * Bounded deliberately. This runs on every page render, and a practice that
 * has been collecting reviews for two years would otherwise serialise every
 * one of them into the HTML of every visit. A marketing page wants a
 * convincing sample, not an archive — raise the limit if a client wants more,
 * but it should always have one.
 */
const PUBLIC_REVIEW_LIMIT = 24;

function listApproved(limit: number = PUBLIC_REVIEW_LIMIT) {
  return prisma.review.findMany({
    where: { status: "APPROVED" },
    take: limit,
    // id breaks the tie so the order is at least *stable*: createdAt is
    // timestamp(3), and two rows written in the same millisecond would
    // otherwise come back in whatever order Postgres feels like, reshuffling
    // between page loads. cuid() is not guaranteed sortable, so this fixes
    // determinism, not chronology — within one millisecond either order is
    // defensible, but flipping between refreshes is not.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

/**
 * The moderation queue. Capped so a spam flood cannot make the dashboard
 * unloadable — the count alongside tells staff whether more are waiting.
 */
const MODERATION_PAGE_SIZE = 100;

async function listPending(limit: number = MODERATION_PAGE_SIZE) {
  const [reviews, total] = await Promise.all([
    prisma.review.findMany({
      where: { status: "PENDING" },
      take: limit,
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
    }),
    prisma.review.count({ where: { status: "PENDING" } }),
  ]);

  return { reviews, total };
}

function approveReview(id: string) {
  return prisma.review.update({
    where: { id },
    data: { status: "APPROVED" },
  });
}

// Rejected reviews are deleted rather than kept in a "REJECTED" state — low
// enough volume for a small business that there's no value in retaining
// spam/rejected submissions, and it keeps the moderation queue's meaning
// unambiguous (every row in it is something nobody has decided on yet).
function rejectReview(id: string) {
  return prisma.review.delete({ where: { id } });
}

export const reviewService = {
  createReview,
  listApproved,
  listPending,
  approveReview,
  rejectReview,
};
