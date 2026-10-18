import type { Metadata } from "next";

import { PackagesTable } from "@/components/blocks/packages-table";
import { Section } from "@/components/blocks/section";
import { siteConfig } from "@/config/site.config";
import { getCourseCatalog } from "@/features/course-catalog";

/** Prices are edited at /dashboard/courses, so they are read per request. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `BDE course packages — ${siteConfig.business.name}`,
  description:
    "Silver, Gold and Platinum Beginner Driver Education packages. Every package is the full MTO-approved course; they differ on in-car hours and road-test support.",
  alternates: { canonical: "/packages" },
};

export default async function PackagesPage() {
  const { tiers, lessonClasses } = await getCourseCatalog();
  const hourlyPrice = lessonClasses.find((c) => c.licence === "G2")?.hourlyPrice ?? "";

  return (
    <main className="flex-1">
      <Section tone="plain">
        <PackagesTable tiers={tiers} hourlyPrice={hourlyPrice} headingLevel="h1" />
      </Section>
    </main>
  );
}
