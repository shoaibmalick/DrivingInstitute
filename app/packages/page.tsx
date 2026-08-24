import type { Metadata } from "next";

import { PackagesTable } from "@/components/blocks/packages-table";
import { Section } from "@/components/blocks/section";
import { siteConfig } from "@/config/site.config";

export const metadata: Metadata = {
  title: `BDE course packages — ${siteConfig.business.name}`,
  description:
    "Silver, Gold and Platinum Beginner Driver Education packages. Every package is the full MTO-approved course; they differ on in-car hours and road-test support.",
  alternates: { canonical: "/packages" },
};

export default function PackagesPage() {
  return (
    <main className="flex-1">
      <Section tone="plain">
        <PackagesTable />
      </Section>
    </main>
  );
}
