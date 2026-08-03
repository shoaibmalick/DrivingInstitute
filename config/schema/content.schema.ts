import { z } from "zod";

export const serviceSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  durationMinutes: z.number().int().positive(),
  priceFrom: z.number().nonnegative().optional(),
});
export type Service = z.infer<typeof serviceSchema>;
export const servicesSchema = z.array(serviceSchema);

export const teamMemberSchema = z.object({
  slug: z.string().min(1),
  name: z.string().min(1),
  role: z.string().min(1),
  bio: z.string().min(1),
  photo: z.string().min(1).optional(),
});
export type TeamMember = z.infer<typeof teamMemberSchema>;
export const teamMembersSchema = z.array(teamMemberSchema);

export const testimonialSchema = z.object({
  authorName: z.string().min(1),
  quote: z.string().min(1),
  rating: z.number().int().min(1).max(5).optional(),
});
export type Testimonial = z.infer<typeof testimonialSchema>;
export const testimonialsSchema = z.array(testimonialSchema);
