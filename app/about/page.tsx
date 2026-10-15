import type { Metadata } from "next";
import Link from "next/link";

import { Section, SectionHeading } from "@/components/blocks/section";
import { Reveal } from "@/components/motion/reveal";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import { siteConfig } from "@/config/site.config";
import { getBusiness } from "@/features/site-settings";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: `About — ${siteConfig.business.name}`,
  description:
    "Over thirty years teaching people to drive across the Greater Toronto Area and Durham Region. Certified instructors, dual-control cars, and a calm approach.",
  alternates: { canonical: "/about" },
};

/**
 * The about page.
 *
 * The claims here — three decades, thousands of students, high first-time pass
 * rates — are the kind a business makes about itself and nobody else can check.
 * On this demo they are fiction along with the business.
 *
 * The rule they illustrate still holds in a real repo: a self-claim goes on the
 * page only when the client has stated it, never inferred from the market and
 * never borrowed from a competitor's site. See DEMO.md §4.3 for the two claims
 * on this site that are regulatory rather than self-reported, and how the
 * difference is written.
 */

const HISTORY = [
  {
    title: "Founded on safety",
    body: "Serving local communities for over three decades, with the same priority throughout.",
  },
  {
    title: "Trusted expertise",
    body: "Thousands of students trained and sent out onto the road ready for it.",
  },
  {
    title: "A proven record",
    body: "High first-time pass rates on road tests, because students sit them when they are ready.",
  },
] as const;

const WHY_US = [
  {
    title: "Expert instruction",
    body: "Certified instructors with years of real-world teaching experience behind them.",
  },
  {
    title: "A calm approach",
    body: "Patient lessons designed to take the anxiety out of learning. Most people arrive nervous; nobody should stay that way.",
  },
  {
    title: "Flexible timing",
    body: "Lessons scheduled around school, work and everything else.",
  },
  {
    title: "Modern vehicles",
    body: "Dual-control automatic cars, kept in excellent condition.",
  },
] as const;

export default async function AboutPage() {
  // The phone number the owner sets at /dashboard/settings.
  const business = await getBusiness();
  return (
    <main className="flex-1">
      <Section tone="plain" width="narrow">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Thirty years of teaching people to drive
        </h1>
        <p className="text-muted-foreground mt-4 text-lg leading-relaxed">
          Northline Driving School offers safe, patient, expert instruction. We help new drivers and
          returning adults build genuine road confidence, learn defensive driving properly, and walk
          into a road test ready for it.
        </p>
      </Section>

      <Section tone="muted">
        <SectionHeading eyebrow="Our history" title="Where we came from" />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {HISTORY.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.08} className="h-full">
              <li className={`${CARD_SURFACE} h-full p-6`}>
                <h3 className="text-foreground text-lg font-semibold">{item.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="plain">
        <SectionHeading eyebrow="Why choose us" title="What you get with Northline" />
        <ul className="mt-10 grid gap-6 sm:grid-cols-2">
          {WHY_US.map((item, index) => (
            <Reveal key={item.title} delay={index * 0.08} className="h-full">
              <li className={`${CARD_SURFACE} h-full p-6`}>
                <h3 className="text-foreground text-lg font-semibold">{item.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{item.body}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="ink" width="narrow">
        <p className="text-ink-muted text-xs font-semibold tracking-[0.14em] uppercase">
          Our mission
        </p>
        <p className="mt-4 text-2xl leading-snug font-medium text-balance sm:text-3xl">
          We teach more than how to pass a test. We build skills for a lifetime of safe driving, and
          we treat every student like family.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link href="/book" className={buttonVariants({ size: "lg" })}>
            Book a lesson
          </Link>
          <a
            href={`tel:${business.phone}`}
            className={cn(buttonVariants({ size: "lg", variant: "outline" }), BUTTON_ON_DARK)}
          >
            {business.phone}
          </a>
        </div>
      </Section>
    </main>
  );
}
