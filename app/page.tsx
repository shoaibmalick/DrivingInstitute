import Link from "next/link";

import { HeroDriving } from "@/components/blocks/hero-driving";
import { Reveal } from "@/components/motion/reveal";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { LicencePath } from "@/components/blocks/licence-path";
import { PackagesTable } from "@/components/blocks/packages-table";
import { Section, SectionHeading } from "@/components/blocks/section";
import { Testimonials } from "@/components/blocks/testimonials";
import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import { BDE_CORE } from "@/config/content/packages";
import { services } from "@/config/content/services";
import { testimonials } from "@/config/content/testimonials";
import { siteConfig } from "@/config/site.config";
import { cn } from "@/lib/utils";

/**
 * The homepage.
 *
 * No `force-dynamic`, unlike the kit's version — that was there to stop live
 * booking slots and approved reviews freezing at build time, and MegaCity reads
 * neither. Everything on this page comes from config.
 *
 * It is still server-rendered per request, though, and NOT because of anything
 * here: the root layout calls `getActiveTheme()`, which awaits `connection()`
 * to read the client's chosen palette, and that opts every route in the app out
 * of static rendering. The build output confirms it — every route is marked
 * dynamic.
 *
 * Worth knowing before anyone tries to "fix" the Lighthouse score by adding
 * `export const revalidate` here: it would do nothing while the layout does
 * that. Making this page genuinely static means changing how the theme is
 * read, which is shared behaviour and belongs upstream.
 */

const CLAIMS = [
  {
    title: "MTO-approved",
    body: `Our Beginner Driver Education course is approved by Ontario's Ministry of Transportation, and we file your completion with them.`,
  },
  {
    title: `G2 test at ${BDE_CORE.g2EligibilityMonths} months`,
    body: "Graduates can take the G2 road test after eight months rather than waiting the standard twelve.",
  },
  {
    title: "Insurance discount",
    // Conditional on purpose. See specification.md §4.3: the discount is real
    // but depends entirely on the insurer, and "save 40%" is a promise this
    // business cannot keep on someone else's behalf.
    body: "Many insurers offer a discount to BDE graduates. Ask yours what they do — it is worth the phone call.",
  },
] as const;

export default function Home() {
  return (
    <main className="flex-1">
      <HeroDriving business={siteConfig.business} />

      <Section tone="plain">
        <SectionHeading
          eyebrow="Why take an approved course"
          title="Three things a BDE course gets you"
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {CLAIMS.map((claim, index) => (
            <Reveal key={claim.title} delay={index * 0.08} className="h-full">
              <li className={`${CARD_SURFACE} h-full p-6`}>
                <h3 className="text-foreground text-lg font-semibold">{claim.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{claim.body}</p>
              </li>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="muted">
        <PackagesTable />
      </Section>

      <Section tone="plain">
        <SectionHeading
          eyebrow="Already have your G1?"
          title="Private lessons, by the hour"
          lead="Not everyone needs the full course. If you are working towards a road test, or just want time behind the wheel with someone patient, these are booked individually."
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {services.map((service, index) => (
            <Reveal key={service.slug} delay={index * 0.08} className="h-full">
              <li className={`${CARD_SURFACE} h-full p-6`}>
                <h3 className="text-foreground text-lg font-semibold">{service.name}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {service.description}
                </p>
              </li>
            </Reveal>
          ))}
        </ul>
        <Reveal delay={0.24}>
          <Link
            href="/courses"
            className={cn(
              buttonVariants({ variant: "outline" }),
              "mt-8 transition-transform duration-200 hover:-translate-y-0.5",
            )}
          >
            See all courses and lessons
          </Link>
        </Reveal>
      </Section>

      {/*
        The licence path sits after the two selling sections, not between them.
        Someone who already knows they want a course should reach the packages
        and the hourly lessons without scrolling past an explainer; someone who
        does not know the sequence still finds it, and finds it next to the CTA
        that follows.

        `muted` rather than `plain` because the section above it is now plain
        and the one below is ink — this keeps the page alternating instead of
        running two identical bands together.
      */}
      <Section tone="muted">
        <LicencePath />
      </Section>

      {/*
        Gated on there being something to show, which today there is not:
        MegaCity has no reviews to quote and inventing them was not an option.

        The gate is here rather than in the block because the kit's Testimonials
        renders its heading unconditionally — with an empty array it produced a
        bare "What patients say" above nothing, which reads as a broken page.
        (That heading is also the kit's dental vocabulary, which is a second
        reason this client should not render it as-is. Both are worth fixing
        upstream; neither is worth diverging the shared block for while the
        section shows nothing at all.)

        Stays wired so real quotes appear the moment they exist.
      */}
      {testimonials.length > 0 && <Testimonials testimonials={testimonials} />}

      <Section tone="ink">
        <div className="flex flex-col items-start gap-6 md:flex-row md:items-center md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              Ready when you are
            </h2>
            <p className="text-ink-muted mt-3 text-base leading-relaxed">
              Tell us what you are after and we will call you back to arrange it. Serving the
              Greater Toronto Area and Durham Region, with pickup and drop-off included.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/book" className={buttonVariants({ size: "lg" })}>
              Book a lesson
            </Link>
            <a
              href={`tel:${siteConfig.business.phone}`}
              className={cn(buttonVariants({ size: "lg", variant: "outline" }), BUTTON_ON_DARK)}
            >
              {siteConfig.business.phone}
            </a>
          </div>
        </div>
      </Section>
    </main>
  );
}
