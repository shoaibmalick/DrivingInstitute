import { assertNoPlaceholders } from "@/lib/placeholder-guard";

import { siteConfigSchema } from "./schema/site.schema";

/**
 * FICTIONAL BUSINESS. Northline Driving School does not exist.
 *
 * This is a demonstration build — a driving school is a good showcase for the
 * kit because its enquiry pipeline is nothing like a salon's or a
 * restaurant's, and it exercises a feature slice the other demos do not.
 *
 * The address, phone and email below are drawn from ranges reserved for
 * fiction: the 555-01xx phone block, the .example TLD that can never be
 * registered, and a street address that is not a real one. Nothing here can be
 * mistaken for a real listing or misdirect a real call.
 *
 * The guard at the bottom of this file still runs, so a REPLACE_WITH sentinel
 * would block a public build exactly as it would in a real client repo. What
 * makes the fictional values safe to ship instead is the noindex pair in
 * app/layout.tsx and app/robots.ts — see the note there.
 */

/**
 * Values that look like answers but have not been verified.
 *
 * Matched whole and exactly by the guard, so a value here fails a public build
 * exactly as a REPLACE_WITH sentinel would. This is the mechanism for the
 * harder case a sentinel cannot catch: a field somebody filled in with
 * something that reads like an answer.
 *
 * Empty today. When the first unverified-but-plausible value arrives, adding it
 * here is one line and the guard is already wired.
 */
const PROVISIONAL_UNTIL_VERIFIED: readonly string[] = [];

export const siteConfig = siteConfigSchema.parse({
  business: {
    name: "Northline Driving School",
    // `legalName` is deliberately omitted rather than duplicated: the JSON-LD
    // field exists to record a difference between the legal and trading names,
    // and repeating the name says nothing.
    tagline: "Over 30 years in service",
    description:
      "Northline Driving School offers MTO-approved Beginner Driver Education and private G2 and G lessons across the Greater Toronto Area and Durham Region, taught by certified instructors in dual-control vehicles.",
    // Written in the one format lib/phone.ts defines, because the site would
    // otherwise display one shape while its own forms mask another — the
    // enquiry form rewrites what you type into (416)-555-0148 as you type it.
    //
    // 555-01xx is the block reserved for fiction, so this number cannot ring a
    // real household or business however far the page travels.
    phone: "(416)-555-0148",
    email: "hello@northlinedriving.example",

    /**
     * schema.org has no DrivingSchool type — `DrivingSchoolVehicleUsage`
     * describes a vehicle, not a business. `AutomotiveBusiness` is real but its
     * subtypes are dealers, repair shops and rentals, and it is not in this
     * schema's allowed list. `EducationalOrganization` is not a LocalBusiness
     * subtype, so it would forfeit the address/hours/geo treatment that matters
     * most for a neighbourhood driving school.
     *
     * LocalBusiness is the honest answer. See DEMO.md §3.3.
     */
    schemaType: "LocalBusiness",

    // Set before anything else. It defaults to UTC, which would render a
    // student's preferred start date as the wrong day — and would look correct
    // to anyone testing from Ontario.
    //
    // A named zone rather than a fixed offset is the point: America/Toronto
    // moves between EST and EDT on its own, where a hardcoded -05:00 would be
    // wrong for eight months of the year.
    timezone: "America/Toronto",
    currency: "CAD",

    address: {
      // Not a real street. The city is left as a real district because every
      // page of copy talks about serving the GTA and Durham Region, and a
      // fictional city would make that geography incoherent — the fiction
      // needs to sit at the street, not the map.
      street: "12 Demo Parkway, Suite 210",
      city: "North York",
      state: "ON",
      zip: "M3L 0A1",
      country: "CA",
    },

    /**
     * Seven days, 9–7, which is what driving schools in this market publish.
     *
     * Worth knowing for a real client repo: hours cannot be held back with a
     * REPLACE_WITH sentinel the way a phone number can, because the schema
     * requires `HH:MM` or null and there is no string that is both valid and
     * visibly provisional. So a guessed set of hours reaches Google through
     * the LocalBusiness JSON-LD looking exactly like a confirmed one. Ask for
     * them explicitly at intake rather than inferring them from a phrase.
     */
    hours: (["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const).map((day) => ({
      day,
      opens: "09:00",
      closes: "19:00",
    })),

    /**
     * Hero photography — one image, deliberately.
     *
     * ## Why there is only one
     *
     * This repo inherited three. Two were removed during the rebrand because
     * they carried a real driving school's identity baked into the pixels: a
     * logo and wordmark across a car door and roof sign in one, the same name
     * on a door panel in the other, alongside DriveTest centre signage that
     * asserts a relationship with the MTO's testing contractor.
     *
     * That is the rule from the onboarding checklist, applied to ourselves:
     * **reject any photograph carrying another business's branding.** On this
     * site those images would read as a claim about Northline, and Northline
     * does not exist. Renaming the config while leaving another company's
     * livery in the hero would have rebranded everything except the part a
     * visitor actually looks at.
     *
     * The survivor is an interior shot — an instructor and a student in the
     * cabin, Toronto visible through the windscreen — with no legible mark on
     * anything. It is the LCP element and loads eagerly.
     *
     * ## What a single image means for the slideshow
     *
     * components/motion/hero-slideshow.tsx requires two before it starts a
     * timer, so this renders as one still photograph and no rotation. That is
     * a supported state rather than a degraded one, and it is why the
     * crossfade is not visible on this demo.
     *
     * Adding more is one line here. Anything added must clear the same bar:
     * no other business's name, logo, livery or signage anywhere in frame.
     *
     * ## These are the defaults
     *
     * The business uploads, reorders, hides and removes hero images itself at
     * /dashboard/media (up to six). This list is what the homepage shows until
     * the first save there, and again after "Restore original images". Read
     * the live list through getSiteMedia, not from here.
     */
    heroImages: ["/images/hero/lesson-downtown.jpg"],
  },

  nav: [
    { label: "Courses", href: "/courses" },
    { label: "Packages", href: "/packages" },
    // Hidden by app/layout.tsx when the g1TestPrep flag is off.
    { label: "G1 Practice Test", href: "/g1-practice-test" },
    { label: "About", href: "/about" },
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
  ],

  seo: {
    defaultTitle: "Northline Driving School — MTO-approved BDE and driving lessons in the GTA",
    defaultDescription:
      "MTO-approved Beginner Driver Education and private G2 and G driving lessons across the Greater Toronto Area and Durham Region. Over 30 years of instruction, certified instructors, pickup and drop-off included.",
    // The full lockup, for link previews. The header, footer and favicon use
    // only the emblem cropped from it, since the lockup is unreadable at 44px.
    ogImage: "/images/logo/og-image.jpg",
  },
});

/**
 * Fail the build, not the request.
 *
 * Asserted at module scope so importing the config is enough to fail, and every
 * route imports the config. The JSON-LD builder checks these too, but that runs
 * at render time — on a site with force-dynamic pages nothing would be
 * evaluated during `next build`, and a deploy would sail through publishing
 * exactly what this is meant to stop.
 *
 * Only fires on a public deploy (a production build pointed at a real
 * hostname), so local and CI builds stay green while content is still arriving.
 *
 * Runs against the parsed object rather than the literal above, so a value
 * supplied by an environment variable is checked the same way.
 */
assertNoPlaceholders(
  {
    "business.name": siteConfig.business.name,
    "business.tagline": siteConfig.business.tagline,
    "business.phone": siteConfig.business.phone,
    "business.email": siteConfig.business.email,
    "business.address.street": siteConfig.business.address?.street,
    "business.address.city": siteConfig.business.address?.city,
    "business.address.state": siteConfig.business.address?.state,
    "business.address.zip": siteConfig.business.address?.zip,
  },
  "config/site.config.ts",
  PROVISIONAL_UNTIL_VERIFIED,
);
