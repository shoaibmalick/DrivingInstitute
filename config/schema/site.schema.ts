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
  business: z
    .object({
      name: z.string().min(1),
      /**
       * The registered company name, where it differs from the trading name.
       *
       * Optional, because most clients have only one and repeating it would be
       * noise. Where they differ, the trading name is what appears on the page
       * and this one goes in the JSON-LD's `legalName` — the field a search
       * engine reconciles against a business registry, which is why guessing it
       * from the trading name would be worse than omitting it.
       */
      legalName: z.string().min(1).optional(),
      /**
       * The homepage headline, with one word in it that cycles.
       *
       * Optional, and **off unless a client sets it** — the words are a statement
       * about who that business serves ("salons, clinics, restaurants"), so there
       * is no sensible default and a generic one would be wrong for everybody.
       * Omitted, the hero renders `tagline` exactly as it always has.
       *
       * Split into a fixed lead and a list rather than one string with a
       * placeholder, because the two halves are typographically different things:
       * only the second is coloured as an accent, and only the second needs a
       * reserved width so the line does not reflow as it changes.
       *
       * At least two words — one would render a cycling element that never
       * cycles, and an animation quietly doing nothing is worse than not using it.
       */
      heroHeadline: z
        .object({
          /** The part that does not change — "Legal counsel for". */
          lead: z.string().min(1),
          /** The words that cycle through the slot after it. */
          rotating: z.array(z.string().min(1)).min(2),
        })
        .optional(),
      tagline: z.string().min(1),
      description: z.string().min(1),
      phone: z.string().min(1),
      email: z.email(),
      /**
       * The street address of the premises customers visit.
       *
       * **Optional**, because not every client has premises. A mobile business —
       * a driving instructor, a mobile groomer, a trades contractor — works from
       * a service area rather than an address, and the honest answer for them is
       * no address at all rather than a plausible one.
       *
       * That distinction is not cosmetic. Every field here is published as a
       * schema.org `PostalAddress` in the LocalBusiness JSON-LD, so inventing a
       * street to satisfy a required field tells a search engine there is a
       * place customers can go. It will be shown on a map, and people will turn
       * up at it.
       *
       * Omit it and set `areaServed` instead. One of the two is required — see
       * the refinement below — because a business with neither tells a search
       * engine nothing about where it operates.
       */
      address: z
        .object({
          street: z.string().min(1),
          city: z.string().min(1),
          state: z.string().min(1),
          zip: z.string().min(1),
          country: z.string().min(1),
        })
        .optional(),
      /**
       * Where a business without premises actually works, as named places —
       * `["Greater Toronto Area", "Durham Region"]`.
       *
       * Published as schema.org `areaServed`. Free text rather than an enum: the
       * useful unit varies by country and by trade (a region, a set of suburbs, a
       * postcode group), and the client is the one who knows which their
       * customers search for.
       *
       * A business with premises may set it too — serving a wider area than the
       * one address implies is ordinary.
       */
      areaServed: z.array(z.string().min(1)).min(1).optional(),
      hours: z.array(businessHoursSchema),
      // Optional hero image, as a path under /public (e.g.
      // "/images/hero/hero-1.jpg"). Omitted → Hero renders text-only in a
      // single column, exactly as it did before images were supported.
      /**
       * Hero photographs, as paths under /public.
       *
       * A list rather than one path, because HeroCinematic crossfades between
       * them. One entry behaves exactly as a single image does; an empty list
       * renders the hero text-only, which is the state every new clone starts in.
       *
       * **This is client-supplied input, and the checklist asks for it at
       * intake.** It is the largest visual decision on the site and the hardest
       * thing to substitute for later. See "Hero photography" in CLAUDE.md.
       *
       * Defaulted, so a client repo that has not merged this keeps parsing.
       */
      heroImages: z.array(z.string().min(1)).default([]),
      /**
       * Single-image form, read only when `heroImages` is empty.
       *
       * Kept so a client repo that set `heroImage` before the list existed still
       * renders its photograph after merging this down.
       */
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
      /**
       * ISO 4217 currency this business charges in.
       *
       * A closed set rather than a free string: a typo here does not fail
       * visibly, it just makes Stripe reject the charge at the till, and it
       * makes every price on the site render in the wrong denomination.
       *
       * Defaults to CAD, which is a deliberate choice rather than a neutral
       * one. Stripe's currency was previously the literal "usd" in
       * submit-booking.ts, so every deployment charged US dollars — including
       * two Ontario clients. Defaulting to CAD fixes both on merge instead of
       * leaving them wrong until someone remembers. A business anywhere else
       * sets this explicitly, and the onboarding checklist says so.
       *
       * This is read on the server and never from a request. The security
       * review recorded the old literal as what stopped a client-supplied
       * value reaching a PaymentIntent; making it configurable must not
       * weaken that.
       */
      currency: z.enum(["CAD", "USD", "GBP", "EUR", "AUD", "NZD"]).default("CAD"),
    })
    /**
     * A business must say where it operates, one way or the other.
     *
     * `address` is for premises customers visit; `areaServed` is for a mobile
     * business that travels to them. Either answers "where are you?"; neither
     * leaves the LocalBusiness JSON-LD with no location at all, which is the
     * one combination that helps nobody — the listing is then indistinguishable
     * from a business that forgot to fill its config in.
     *
     * Enforced here rather than left to review because the failure is silent:
     * the site renders perfectly and only the search listing is impoverished.
     */
    .refine((business) => business.address !== undefined || business.areaServed !== undefined, {
      message: "Set business.address (premises) or business.areaServed (mobile), or both",
      path: ["address"],
    }),
  nav: z.array(navLinkSchema).min(1),
  seo: z.object({
    defaultTitle: z.string().min(1),
    defaultDescription: z.string().min(1),
    ogImage: z.string().min(1).optional(),
  }),
});

export type SiteConfig = z.infer<typeof siteConfigSchema>;
