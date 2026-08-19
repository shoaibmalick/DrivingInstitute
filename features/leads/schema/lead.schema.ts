import { z } from "zod";
import { honeypotField } from "@/lib/honeypot";
import { optionalPhoneSchema } from "@/lib/phone";

export const createLeadSchema = z
  .object({
    name: z.string().min(1).max(200),
    email: z.email(),
    // One format everywhere the public types a number — see lib/phone.ts.
    phone: optionalPhoneSchema,
    message: z.string().min(1).max(2000),
    // Invisible spam trap — accepted, never stored. See lib/honeypot.ts.
    ...honeypotField,
  })
  .strict();

export type CreateLeadInput = z.infer<typeof createLeadSchema>;
