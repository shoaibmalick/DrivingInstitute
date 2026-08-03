import { z } from "zod";

export const createBookingSchema = z.object({
  slotId: z.string().min(1),
  customerName: z.string().min(1).max(200),
  customerEmail: z.email(),
  customerPhone: z.string().max(30).optional(),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;
