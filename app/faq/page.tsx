import type { Metadata } from "next";
import Link from "next/link";

import { FaqAccordion } from "@/components/blocks/faq-accordion";
import { Section } from "@/components/blocks/section";
import { buttonVariants } from "@/components/ui/button";
import { siteConfig } from "@/config/site.config";
import { getBusiness } from "@/features/site-settings";

export const metadata: Metadata = {
  title: `Frequently asked questions — ${siteConfig.business.name}`,
  description:
    "How the MTO-approved BDE course works, when you can take your G2, what to bring to a lesson, and where we teach.",
  alternates: { canonical: "/faq" },
};

export default async function FaqPage() {
  // The phone number the owner sets at /dashboard/settings.
  const business = await getBusiness();
  return (
    <main className="flex-1">
      <Section tone="plain" width="narrow">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Frequently asked questions
        </h1>
        <p className="text-muted-foreground mt-4 text-base leading-relaxed">
          The things people ask us most. If yours is not here, call us on{" "}
          <a href={`tel:${business.phone}`} className="text-foreground underline">
            {business.phone}
          </a>{" "}
          — we would rather answer it than have you guess.
        </p>

        <div className="mt-12">
          <FaqAccordion />
        </div>

        <div className="border-border mt-12 border-t pt-8">
          <h2 className="text-foreground text-lg font-semibold">Still not sure?</h2>
          <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
            Send us an enquiry and we will call you back to talk it through. There is no obligation,
            and nothing is booked until we have spoken.
          </p>
          <Link href="/book" className={`${buttonVariants()} mt-5`}>
            Send an enquiry
          </Link>
        </div>
      </Section>
    </main>
  );
}
