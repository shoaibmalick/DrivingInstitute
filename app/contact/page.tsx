import type { Metadata } from "next";

import { Section } from "@/components/blocks/section";
import { siteConfig } from "@/config/site.config";
import { LeadForm } from "@/features/leads";
import { getBusiness } from "@/features/site-settings";
import { groupOpeningHours } from "@/lib/hours";

export const metadata: Metadata = {
  title: `Contact — ${siteConfig.business.name}`,
  description:
    "Call, email or send us a message. Northline Driving School, 1593 Wilson Ave, North York — serving the Greater Toronto Area and Durham Region.",
  alternates: { canonical: "/contact" },
};

/**
 * The hours are grouped into a short timetable — "Monday – Sunday: 9:00 AM –
 * 7:00 PM" rather than seven identical rows — by the same function the
 * dashboard's hours preview uses, so the preview cannot disagree with this page.
 */
export default async function ContactPage() {
  // getBusiness, not siteConfig: the phone, email, address and hours here are
  // the ones the owner sets at /dashboard/settings. Reading config directly
  // meant a saved week never reached this page.
  const business = await getBusiness();
  const hours = groupOpeningHours(business.hours);

  return (
    <main className="flex-1">
      <Section tone="plain">
        <div className="grid gap-12 lg:grid-cols-2">
          <div>
            <h1 className="text-4xl font-semibold tracking-tight text-balance">Contact us</h1>
            <p className="text-muted-foreground mt-4 text-base leading-relaxed">
              The quickest way to reach us is the phone. If you would rather write, use the form and
              we will get back to you.
            </p>

            <dl className="mt-10 flex flex-col gap-6">
              <div>
                <dt className="text-muted-foreground text-sm font-medium">Phone</dt>
                <dd className="text-foreground mt-1 text-lg">
                  <a href={`tel:${business.phone}`} className="hover:underline">
                    {business.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm font-medium">Email</dt>
                <dd className="text-foreground mt-1 text-lg">
                  <a href={`mailto:${business.email}`} className="break-all hover:underline">
                    {business.email}
                  </a>
                </dd>
              </div>
              {business.address && (
                <div>
                  <dt className="text-muted-foreground text-sm font-medium">Address</dt>
                  <dd className="text-foreground mt-1 leading-relaxed">
                    {business.address.street}
                    <br />
                    {business.address.city}, {business.address.state} {business.address.zip}
                  </dd>
                </div>
              )}
              <div>
                <dt className="text-muted-foreground text-sm font-medium">Hours</dt>
                <dd className="text-foreground mt-1 leading-relaxed">
                  {hours.map((group) => (
                    <div key={group.label}>
                      {group.label}: {group.time}
                    </div>
                  ))}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground text-sm font-medium">Where we teach</dt>
                <dd className="text-foreground mt-1 leading-relaxed">
                  Greater Toronto Area and Durham Region. Pickup and drop-off included with every
                  package.
                </dd>
              </div>
            </dl>
          </div>

          <div className="border-border bg-card rounded-xl border p-6 sm:p-8">
            <h2 className="text-foreground text-xl font-semibold">Send us a message</h2>
            <p className="text-muted-foreground mt-2 text-sm">
              Looking to book a lesson? The{" "}
              <a href="/book" className="text-foreground underline">
                enquiry form
              </a>{" "}
              collects what we need to arrange it.
            </p>
            <div className="mt-6">
              <LeadForm />
            </div>
          </div>
        </div>
      </Section>
    </main>
  );
}
