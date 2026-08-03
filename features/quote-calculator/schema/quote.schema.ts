import { z } from "zod";

export const quoteRequestSchema = z.object({
  serviceSlug: z.string().min(1),
  selections: z.record(z.string(), z.union([z.boolean(), z.number()])),
  name: z.string().min(1).max(200),
  email: z.email(),
  phone: z.string().max(30).optional(),
});

export type QuoteRequestInput = z.infer<typeof quoteRequestSchema>;
