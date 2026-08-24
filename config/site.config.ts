import { assertNoPlaceholders } from "@/lib/placeholder-guard";

import { siteConfigSchema } from "./schema/site.schema";

/**
 * MegaCity Driving School — business identity.
 *
 * Every value below marked FACT in specification.md §3 came from the client
 * directly. Nothing here is inferred from a competitor, and nothing is a
 * plausible-looking invention — see the note on hours, which is the one field
 * carrying an assumption, and lib/placeholder-guard.ts for why that distinction
 * is enforced rather than trusted.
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
    name: "MegaCity Driving School",
    // The client confirmed the legal name is identical to the trading name, so
    // `legalName` is deliberately omitted rather than duplicated: the JSON-LD
    // field exists to record a difference, and repeating the name says nothing.
    tagline: "Over 30 years in service",
    description:
      "MegaCity Driving School offers MTO-approved Beginner Driver Education and private G2 and G lessons across the Greater Toronto Area and Durham Region, taught by certified instructors in dual-control vehicles.",
    // The client supplied "416-249-3555". Written in the one format
    // lib/phone.ts defines, because the site would otherwise display one shape
    // while its own forms mask another — the enquiry form rewrites what you
    // type into (416)-249-3555 as you type it. Same correction the Golden Fork
    // build had to make. The number itself is unchanged.
    phone: "(416)-249-3555",
    email: "info-megacitydriving@gmail.com",

    /**
     * schema.org has no DrivingSchool type — `DrivingSchoolVehicleUsage`
     * describes a vehicle, not a business. `AutomotiveBusiness` is real but its
     * subtypes are dealers, repair shops and rentals, and it is not in this
     * schema's allowed list. `EducationalOrganization` is not a LocalBusiness
     * subtype, so it would forfeit the address/hours/geo treatment that matters
     * most for a neighbourhood driving school.
     *
     * LocalBusiness is the honest answer. See specification.md §3.3.
     */
    schemaType: "LocalBusiness",

    // Set before anything else. It defaults to UTC, which would render a
    // student's preferred start date as the wrong day — and would look correct
    // to anyone testing from Ontario.
    //
    // The client wrote "9 AM EST to 7 PM EST". A named zone rather than a fixed
    // offset is the point: America/Toronto moves between EST and EDT on its
    // own, where a hardcoded -05:00 would be wrong for eight months of the year.
    timezone: "America/Toronto",
    currency: "CAD",

    address: {
      street: "1593 Wilson Ave, Suite 205, Jane & Wilson York Plaza",
      city: "North York",
      state: "ON",
      zip: "M3L 1A5",
      country: "CA",
    },

    /**
     * ASSUMPTION, and the only one in this file. Flagged in specification.md
     * §3.1 and outstanding with the client.
     *
     * The client gave "9 AM to 7 PM" without saying which days. Seven days is
     * the reading that matches both the phrasing and the market — the nearest
     * competitor publishes Monday to Sunday, 9–7 — but it is an inference, and
     * these hours reach Google through the LocalBusiness JSON-LD.
     *
     * It cannot be held back with a sentinel: the schema requires `HH:MM` or
     * null, so there is no string that is both valid and visibly provisional.
     * Hence the comment. If the client comes back with anything other than
     * seven days, this is the line to change.
     */
    hours: (["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const).map((day) => ({
      day,
      opens: "09:00",
      closes: "19:00",
    })),

    /**
     * Hero photography, crossfaded at five-second intervals.
     *
     * ONE image, and it is one on purpose. The client supplied five; four were
     * unusable and are recorded here so they are not re-added by someone who
     * finds them in public/Images and assumes they were forgotten:
     *
     *   Hatchback_cars_parked_in_lot — UK licence plates (FL66 EFC) and a
     *     skyline that is not Toronto.
     *   image.png — a right-hand-drive car in Hong Kong: Chinese signage, HK
     *     taxis, "LEARNER DRIVER" rather than Ontario's "Student Driver".
     *   Student_holding_driver's_license — the DriveTest trademark on the
     *     building AND as a decal on MegaCity's own car, which asserts an
     *     official affiliation that does not exist.
     *   Instructor_and_student_standing — the car reads "Est. 2005", which is
     *     21 years and contradicts both the tagline and the /about copy.
     *
     * The slideshow does not rotate on one image (see HeroSlideshow), so this
     * is a still today and becomes a crossfade the moment a second usable
     * photograph lands. Nothing else needs changing.
     *
     * Re-encoded to 126 KB from 660 KB at quality 82. It is the LCP element on
     * the busiest page and the source was well over the 400 KB budget.
     */
    heroImages: ["/images/hero/lesson-downtown.jpg"],
  },

  nav: [
    { label: "Courses", href: "/courses" },
    { label: "Packages", href: "/packages" },
    { label: "About", href: "/about" },
    { label: "FAQ", href: "/faq" },
    { label: "Contact", href: "/contact" },
  ],

  seo: {
    defaultTitle: "MegaCity Driving School — MTO-approved BDE and driving lessons in the GTA",
    defaultDescription:
      "MTO-approved Beginner Driver Education and private G2 and G driving lessons across the Greater Toronto Area and Durham Region. Over 30 years of instruction, certified instructors, pickup and drop-off included.",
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
    "business.address.street": siteConfig.business.address.street,
    "business.address.city": siteConfig.business.address.city,
    "business.address.state": siteConfig.business.address.state,
    "business.address.zip": siteConfig.business.address.zip,
  },
  "config/site.config.ts",
  PROVISIONAL_UNTIL_VERIFIED,
);
