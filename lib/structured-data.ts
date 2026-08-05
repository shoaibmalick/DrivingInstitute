import type { SiteConfig } from "@/config/schema/site.schema";

/**
 * schema.org LocalBusiness data for the homepage.
 *
 * This is what lets a search engine understand that the site belongs to a real
 * business at a real address with real opening hours, rather than inferring it
 * from prose. For a business whose customers find it by searching its town, it
 * is the difference between a plain result and a listing with hours, a phone
 * number and a map pin.
 *
 * Built from the same config that renders the page, so it cannot drift from
 * what a visitor is told — structured data that disagrees with the page is
 * worse than none, and search engines treat it as a reason for distrust.
 */

const DAY_NAMES: Record<SiteConfig["business"]["hours"][number]["day"], string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

export function buildLocalBusinessSchema(config: SiteConfig, siteUrl: string) {
  const { business, seo } = config;

  // A day the business is shut is expressed by *omitting* it. Emitting an entry
  // with null times would be malformed, and emitting 00:00–00:00 would claim
  // the business is open at midnight.
  const openingHours = business.hours
    .filter((entry) => entry.opens !== null && entry.closes !== null)
    .map((entry) => ({
      "@type": "OpeningHoursSpecification",
      dayOfWeek: DAY_NAMES[entry.day],
      opens: entry.opens,
      closes: entry.closes,
    }));

  return {
    "@context": "https://schema.org",
    "@type": business.schemaType,
    name: business.name,
    description: business.description,
    url: siteUrl,
    telephone: business.phone,
    email: business.email,
    address: {
      "@type": "PostalAddress",
      streetAddress: business.address.street,
      addressLocality: business.address.city,
      addressRegion: business.address.state,
      postalCode: business.address.zip,
      addressCountry: business.address.country,
    },
    ...(openingHours.length > 0 ? { openingHoursSpecification: openingHours } : {}),
    // Relative paths are meaningless to a crawler that fetched the JSON from
    // elsewhere, so make it absolute.
    ...(seo.ogImage ? { image: new URL(seo.ogImage, siteUrl).toString() } : {}),
  };
}

/**
 * Serialise for embedding in a <script type="application/ld+json"> tag.
 *
 * The escaping is not optional. JSON inside a script element ends at the first
 * literal "</script>", so a config value containing one would close the tag
 * early and the remainder would be parsed as HTML. Escaping "<" removes the
 * possibility entirely rather than relying on nobody ever writing one.
 */
export function serialiseJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
