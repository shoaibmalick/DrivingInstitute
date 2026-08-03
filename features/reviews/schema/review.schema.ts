import { z } from "zod";

export const createReviewSchema = z.object({
  authorName: z.string().min(1).max(200),
  rating: z.number().int().min(1).max(5),
  comment: z.string().min(1).max(1000),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
