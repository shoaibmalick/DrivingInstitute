import { siteConfigSchema } from "./schema/site.schema";

export const siteConfig = siteConfigSchema.parse({
  business: {
    name: "Acme Dental",
    tagline: "Gentle, modern dentistry for the whole family",
    description:
      "Acme Dental provides comprehensive family and cosmetic dentistry in a calm, modern setting — from routine cleanings to same-day emergency care.",
    phone: "(555) 010-2020",
    email: "hello@acmedental.example",
    // Drives the schema.org type in the homepage structured data. Set the most
    // specific subtype that fits the client — Dentist, Attorney, HairSalon and
    // so on earn richer treatment in local search than the generic default.
    schemaType: "Dentist",
    /**
     * ASK THE CLIENT FOR THESE. Empty renders a text-only hero, which is what
     * a fresh clone shows until real photographs arrive.
     *
     * One or more paths under /public; HeroCinematic crossfades between them.
     * Landscape, 2400x1600 or larger, and the first is the LCP element so it
     * should be the strongest one. Exclude any photograph carrying another
     * business's branding — a name on a wall, a product shelf — because on a
     * client's own site it reads as a claim about them.
     */
    heroImages: [],
    // Set this per client. Appointment times are formatted against it rather
    // than the server's clock, so leaving it wrong shows every visitor the
    // wrong opening times. It defaults to UTC only so an un-updated client
    // config keeps parsing after an upstream merge.
    timezone: "America/Chicago",
    address: {
      street: "123 Main St",
      city: "Springfield",
      state: "IL",
      zip: "62701",
      country: "US",
    },
    hours: [
      { day: "mon", opens: "08:00", closes: "17:00" },
      { day: "tue", opens: "08:00", closes: "17:00" },
      { day: "wed", opens: "08:00", closes: "17:00" },
      { day: "thu", opens: "08:00", closes: "17:00" },
      { day: "fri", opens: "08:00", closes: "14:00" },
      { day: "sat", opens: null, closes: null },
      { day: "sun", opens: null, closes: null },
    ],
  },
  nav: [
    { label: "Services", href: "#services" },
    { label: "Team", href: "#team" },
    { label: "Reviews", href: "#testimonials" },
    { label: "Contact", href: "#contact" },
  ],
  seo: {
    defaultTitle: "Acme Dental — Gentle, modern dentistry",
    defaultDescription:
      "Family and cosmetic dentistry in Springfield, IL. Book your visit with Acme Dental today.",
  },
});
