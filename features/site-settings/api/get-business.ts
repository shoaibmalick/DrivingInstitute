import { businessHoursSchema, type SiteConfig } from "@/config/schema/site.schema";
import { siteConfig } from "@/config/site.config";
import { siteSettingsService } from "@/server/services/siteSettingsService";

/**
 * The business's contact details, with any dashboard overrides applied.
 *
 * **Returns the same shape `siteConfig.business` already has**, which is what
 * keeps this change small: every component taking a `business` prop — the
 * hero, the header, the footer, the contact blocks — is untouched. Only the
 * pages that supply that prop had to change, from reading the config directly
 * to awaiting this.
 *
 * **Deliberately does not call `connection()`**, unlike `getActiveTheme`. It
 * would make this unusable everywhere except a render — route handlers and
 * Server Actions both read the business now (the notification recipient, the
 * phone number in every booking email), and `connection()` throws outside a
 * request scope. It is also unnecessary: `getActiveTheme` runs in the root
 * layout and calls it there, so every route under that layout is already
 * per-request. See the "Nothing is cached, deliberately" note in CLAUDE.md.
 *
 * Null columns mean "not overridden", so an untouched deployment returns the
 * configured values unchanged and byte-for-byte. A database that cannot be
 * reached returns them too, rather than failing the render: a business with a
 * temporarily unreachable database should still show a phone number somebody
 * can ring.
 */
export async function getBusiness(): Promise<SiteConfig["business"]> {
  try {
    const settings = await siteSettingsService.getSettings();

    return {
      ...siteConfig.business,
      phone: settings.businessPhone ?? siteConfig.business.phone,
      email: settings.businessEmail ?? siteConfig.business.email,
      ...resolveAddress(settings),
      hours: parseHours(settings.openingHours) ?? siteConfig.business.hours,
    };
  } catch (error) {
    console.error("[business] could not read contact overrides; using config", error);
    return siteConfig.business;
  }
}

/**
 * Merge the stored address overrides with config, per field.
 *
 * Returns `{}` rather than a partial address when the result is incomplete,
 * because `business.address` is all-or-nothing: every field is required when it
 * is present, and a half-filled PostalAddress in the JSON-LD is worse than none.
 *
 * Both sources are allowed to be absent. A mobile business sets no address in
 * config and overrides nothing in the dashboard, and must still get a valid
 * business object back — before this, reading `siteConfig.business.address.street`
 * on such a config threw, and the catch in getBusiness turned it into a silent
 * fallback that hid the cause.
 */
function resolveAddress(settings: {
  addressStreet: string | null;
  addressCity: string | null;
  addressState: string | null;
  addressZip: string | null;
  addressCountry: string | null;
}): Pick<SiteConfig["business"], "address"> | Record<string, never> {
  const configured = siteConfig.business.address;
  const address = {
    street: settings.addressStreet ?? configured?.street,
    city: settings.addressCity ?? configured?.city,
    state: settings.addressState ?? configured?.state,
    zip: settings.addressZip ?? configured?.zip,
    country: settings.addressCountry ?? configured?.country,
  };

  const complete = Object.values(address).every(
    (value) => typeof value === "string" && value !== "",
  );
  return complete ? { address: address as NonNullable<SiteConfig["business"]["address"]> } : {};
}

/**
 * Validate the stored week on the way *out*, not only on the way in.
 *
 * A Json column holds whatever was last written to it, and "whatever was last
 * written" includes rows from a schema that has since changed, or from a hand
 * edit in a database client. Re-parsing means a malformed week falls back to
 * config rather than reaching `summariseOpeningHours` or the JSON-LD builder as
 * an unexpected shape — both of which would render the fault as a broken page
 * rather than as a wrong opening time.
 */
function parseHours(value: unknown): SiteConfig["business"]["hours"] | null {
  if (value === null || value === undefined) return null;

  const parsed = businessHoursSchema.array().safeParse(value);
  if (!parsed.success) {
    console.error("[business] stored opening hours are malformed; using config");
    return null;
  }

  return parsed.data;
}
