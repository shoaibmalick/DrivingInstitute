import { prisma } from "@/lib/prisma";

type CreateReviewInput = {
  authorName: string;
  rating: number;
  comment: string;
};

function createReview(input: CreateReviewInput) {
  return prisma.review.create({ data: input });
}

function listApproved() {
  return prisma.review.findMany({
    where: { status: "APPROVED" },
    // id breaks the tie so the order is at least *stable*: createdAt is
    // timestamp(3), and two rows written in the same millisecond would
    // otherwise come back in whatever order Postgres feels like, reshuffling
    // between page loads. cuid() is not guaranteed sortable, so this fixes
    // determinism, not chronology — within one millisecond either order is
    // defensible, but flipping between refreshes is not.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

function listPending() {
  return prisma.review.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
  });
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
