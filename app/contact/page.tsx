import type { Metadata } from "next";

import { Section } from "@/components/blocks/section";
import { LeadForm } from "@/features/leads";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: `Contact — ${siteConfig.business.name}`,
  description:
    "Call, email or send us a message. Northline Driving School, 1593 Wilson Ave, North York — serving the Greater Toronto Area and Durham Region.",
  alternates: { canonical: "/contact" },
};

const DAY_LABEL: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

/**
 * Collapses consecutive days sharing the same hours into a range.
 *
 * "Monday – Sunday, 9:00 AM – 7:00 PM" rather than seven identical rows. Seven
 * rows saying the same thing is not a table, it is noise, and it makes the one
 * day that eventually differs much harder to spot.
 */
function summariseHours(hours: typeof siteConfig.business.hours) {
  const groups: { days: string[]; opens: string | null; closes: string | null }[] = [];

  for (const entry of hours) {
    const last = groups.at(-1);
    if (last && last.opens === entry.opens && last.closes === entry.closes) {
      last.days.push(entry.day);
    } else {
      groups.push({ days: [entry.day], opens: entry.opens, closes: entry.closes });
    }
  }

  return groups.map((group) => {
    const first = DAY_LABEL[group.days[0]];
    const last = DAY_LABEL[group.days[group.days.length - 1]];
    const label = group.days.length === 1 ? first : `${first} – ${last}`;
    const time =
      group.opens && group.closes
        ? `${formatTime(group.opens)} – ${formatTime(group.closes)}`
        : "Closed";
    return { label, time };
  });
}

/** "09:00" → "9:00 AM". The config stores 24-hour; nobody reads it that way here. */
function formatTime(value: string): string {
  const [hourText, minute] = value.split(":");
  const hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${minute} ${suffix}`;
}

export default function ContactPage() {
  const { business } = siteConfig;
  const hours = summariseHours(business.hours);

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
              <div>
                <dt className="text-muted-foreground text-sm font-medium">Address</dt>
                <dd className="text-foreground mt-1 leading-relaxed">
                  {business.address.street}
                  <br />
                  {business.address.city}, {business.address.state} {business.address.zip}
                </dd>
              </div>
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
