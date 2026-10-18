import type { Metadata } from "next";

import { Section } from "@/components/blocks/section";
import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { getCourseCatalog } from "@/features/course-catalog";
import { getBusiness } from "@/features/site-settings";
import {
  EnrolmentForm,
  initialNotesFor,
  LESSON_PREFIX,
  PACKAGE_PREFIX,
  type InterestOption,
} from "@/features/enrolment";

export const metadata: Metadata = {
  title: `Book a lesson — ${siteConfig.business.name}`,
  description:
    "Tell us which package or lesson you are interested in and we will call you back to arrange it. Pickup and drop-off included across the GTA and Durham Region.",
  alternates: { canonical: "/book" },
};

/**
 * The enquiry page.
 *
 * The package options come from the course catalogue, so a package renamed at
 * /dashboard/courses reads the same here as on the packages page. The form
 * talks to the API route itself.
 *
 * Called "Book a lesson" in the navigation and "enquiry" in the copy, and the
 * mismatch is deliberate. "Book" is what a visitor is looking for and what
 * every competitor calls it; the copy is then honest that nothing is confirmed
 * until someone rings them. Labelling the nav item "Enquire" would be more
 * precise and would lose people who are scanning for the word they expect.
 */
export default async function BookPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const params = await searchParams;
  // The phone number the owner sets at /dashboard/settings.
  const business = await getBusiness();
  const single = (value: string | string[] | undefined) =>
    Array.isArray(value) ? value[0] : value;

  /**
   * Two entry points, one field. `?package=GOLD` comes from the packages
   * table, `?lesson=g2-lesson` from the courses page. Both resolve to a single
   * option value; the form validates it against the real option list, so a
   * stale link preselects nothing rather than something wrong.
   */
  const requestedPackage = single(params.package);
  const requestedLesson = single(params.lesson);
  const initialInterest = requestedPackage
    ? `${PACKAGE_PREFIX}${requestedPackage}`
    : requestedLesson
      ? `${LESSON_PREFIX}${requestedLesson}`
      : undefined;

  // `?hours=4` from the hours planner or a road-test package card.
  const initialNotes = initialNotesFor(requestedLesson, single(params.hours));

  const { tiers } = await getCourseCatalog();

  const options: InterestOption[] = [
    ...tiers.map((pack) => ({
      value: `${PACKAGE_PREFIX}${pack.tier}`,
      label: `${pack.name} — full BDE course`,
      group: "package" as const,
    })),
    ...services.map((service) => ({
      value: `${LESSON_PREFIX}${service.slug}`,
      label: service.name,
      group: "lesson" as const,
    })),
  ];

  return (
    <main className="flex-1">
      <Section tone="plain" width="narrow">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">Book a lesson</h1>
        <p className="text-muted-foreground mt-4 text-base leading-relaxed">
          Tell us what you are interested in and we will call you back to arrange it around your
          schedule. If you would rather speak to someone now, call{" "}
          <a href={`tel:${business.phone}`} className="text-foreground underline">
            {business.phone}
          </a>
          .
        </p>

        <div className="mt-10">
          <EnrolmentForm
            options={options}
            initialInterest={initialInterest}
            initialNotes={initialNotes}
          />
        </div>
      </Section>
    </main>
  );
}
