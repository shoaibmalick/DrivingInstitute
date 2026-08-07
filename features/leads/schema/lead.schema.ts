import { z } from "zod";
import { honeypotField } from "@/lib/honeypot";

export const createLeadSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.email(),
  phone: z.string().max(30).optional(),
  message: z.string().min(1).max(2000),
  // Invisible spam trap — accepted, never stored. See lib/honeypot.ts.
  ...honeypotField,
});

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
