import { z } from "zod";

export const signupSchema = z.object({
  name: z.string().min(1).max(200),
  email: z.email(),
  password: z.string().min(8).max(100),
});

export type SignupInput = z.infer<typeof signupSchema>;
