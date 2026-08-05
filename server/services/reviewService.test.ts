import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { reviewService } from "./reviewService";

describe("reviewService", () => {
  beforeEach(async () => {
    await prisma.review.deleteMany();
  });

  afterAll(async () => {
    await prisma.review.deleteMany();
    await prisma.$disconnect();
  });

  it("creates a review with PENDING status by default", async () => {
    const review = await reviewService.createReview({
      authorName: "Sam",
      rating: 5,
      comment: "Great!",
    });
    expect(review.status).toBe("PENDING");
  });

  it("does not show a pending review as approved", async () => {
    await reviewService.createReview({ authorName: "Sam", rating: 5, comment: "Great!" });
    const approved = await reviewService.listApproved();
    expect(approved).toHaveLength(0);
  });

  it("shows an approved review once approved", async () => {
    const review = await reviewService.createReview({
      authorName: "Sam",
      rating: 5,
      comment: "Great!",
    });
    await reviewService.approveReview(review.id);

    const approved = await reviewService.listApproved();
    expect(approved).toHaveLength(1);
    expect(approved[0].id).toBe(review.id);

    const { reviews: pending, total } = await reviewService.listPending();
    expect(pending).toHaveLength(0);
    expect(total).toBe(0);
  });

  it("deletes a rejected review rather than keeping a rejected state", async () => {
    const review = await reviewService.createReview({
      authorName: "Spam",
      rating: 1,
      comment: "Not real feedback",
    });
    await reviewService.rejectReview(review.id);

    const found = await prisma.review.findUnique({ where: { id: review.id } });
    expect(found).toBeNull();
  });
});
