import { z } from "zod";

export const navLinkSchema = z.object({
  label: z.string().min(1),
  href: z.string().min(1),
});
export type NavLink = z.infer<typeof navLinkSchema>;

export const businessHoursSchema = z.object({
  day: z.enum(["mon", "tue", "wed", "thu", "fri", "sat", "sun"]),
  opens: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
  closes: z
    .string()
    .regex(/^\d{2}:\d{2}$/)
    .nullable(),
});
export type BusinessHours = z.infer<typeof businessHoursSchema>;

export const siteConfigSchema = z.object({
  business: z.object({
    name: z.string().min(1),
    tagline: z.string().min(1),
    description: z.string().min(1),
    phone: z.string().min(1),
    email: z.email(),
    address: z.object({
      street: z.string().min(1),
      city: z.string().min(1),
      state: z.string().min(1),
      zip: z.string().min(1),
      country: z.string().min(1),
    }),
    hours: z.array(businessHoursSchema),
    // Optional hero image, as a path under /public (e.g.
    // "/images/hero/hero-1.jpg"). Omitted → Hero renders text-only in a
    // single column, exactly as it did before images were supported.
    heroImage: z.string().min(1).optional(),
  }),
  nav: z.array(navLinkSchema).min(1),
  seo: z.object({
    defaultTitle: z.string().min(1),
    defaultDescription: z.string().min(1),
    ogImage: z.string().min(1).optional(),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
