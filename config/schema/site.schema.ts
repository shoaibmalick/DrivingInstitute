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
    /**
     * schema.org type for the structured data at the top of the page.
     *
     * A closed set because a typo here does not break anything visibly — it
     * just quietly stops Google recognising the business, which is the whole
     * point of emitting it. LocalBusiness is the safe general answer; the
     * subtypes earn richer treatment in local results, so use the specific one
     * when it fits. Extend the list rather than passing an arbitrary string.
     */
    schemaType: z
      .enum([
        "LocalBusiness",
        "Dentist",
        "MedicalClinic",
        "LegalService",
        "Attorney",
        "HealthClub",
        "BeautySalon",
        "HairSalon",
        "Restaurant",
        "GeneralContractor",
        "HomeAndConstructionBusiness",
        "ProfessionalService",
      ])
      .default("LocalBusiness"),
    // IANA zone for the practice itself. Appointment times are formatted on
    // the server, where the runtime clock is the deployment's rather than the
    // visitor's — without this, "Thursday 9:20" could render as whatever
    // Vercel's region thinks it is. Defaulted so existing client configs keep
    // parsing when this is merged in from upstream.
    timezone: z.string().min(1).default("UTC"),
  }),
  nav: z.array(navLinkSchema).min(1),
  seo: z.object({
    defaultTitle: z.string().min(1),
    defaultDescription: z.string().min(1),
    ogImage: z.string().min(1).optional(),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
