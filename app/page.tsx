import Link from "next/link";

import { HeroDriving } from "@/components/blocks/hero-driving";
import { Reveal } from "@/components/motion/reveal";
import { LicencePath } from "@/components/blocks/licence-path";
import { HourlyLessons } from "@/components/blocks/hourly-lessons";
import { PackagesTable } from "@/components/blocks/packages-table";
import { RoadRoute, type RoadRouteItem } from "@/components/blocks/road-route";
import { Section, SectionHeading } from "@/components/blocks/section";
import { Testimonials } from "@/components/blocks/testimonials";
import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import { LESSON_TAX_NOTE } from "@/config/content/lesson-packages";
import { BDE_CORE } from "@/config/content/packages";
import { testimonials } from "@/config/content/testimonials";
import { siteConfig } from "@/config/site.config";
import { getCourseCatalog } from "@/features/course-catalog";
import { getSiteMedia } from "@/features/site-media";
import { isFeatureEnabled } from "@/lib/features";
import { cn } from "@/lib/utils";

/**
 * The homepage.
 *
 * `force-dynamic` because the package and lesson prices are read from the
 * course catalogue, which staff edit at /dashboard/courses. The root layout's
 * `connection()` already makes every route per-request, but this page should
 * not depend on that to stay correct.
 */
export const dynamic = "force-dynamic";

const CLAIMS: readonly RoadRouteItem[] = [
  {
    icon: "approved",
    title: "MTO-approved",
    body: `Our Beginner Driver Education course is approved by Ontario's Ministry of Transportation, and we file your completion with them.`,
  },
  {
    icon: "calendar",
    title: `G2 test at ${BDE_CORE.g2EligibilityMonths} months`,
    body: "Graduates can take the G2 road test after eight months rather than waiting the standard twelve.",
  },
  {
    icon: "savings",
    title: "Insurance discount",
    // Conditional on purpose. See DEMO.md §4.3: the discount is real
    // but depends entirely on the insurer, and "save 40%" is a promise this
    // business cannot keep on someone else's behalf.
    body: "Many insurers offer a discount to BDE graduates. Ask yours what they do — it is worth the phone call.",
  },
];

export default async function Home() {
  // Prices come from the dashboard-editable catalogue, not config directly.
  const [{ tiers, lessonClasses }, { heroImages }] = await Promise.all([
    getCourseCatalog(),
    // The hero list the admin manages at /dashboard/media.
    getSiteMedia(),
  ]);
  const fromHourly = lessonClasses.find((c) => c.licence === "G2")?.hourlyPrice ?? "";

  return (
    <main className="flex-1">
      <HeroDriving business={{ ...siteConfig.business, heroImages }} />

      <Section tone="plain">
        <SectionHeading
          eyebrow="Why take an approved course"
          title="Three things a BDE course gets you"
        />
        {/*
          Laid out as a road rather than three boxed cards: the course is the
          route to a licence, and the section draws exactly that. The motion and
          its reasoning live in components/blocks/road-route.tsx.
        */}
        <RoadRoute items={CLAIMS} />
      </Section>

      <Section tone="muted">
        <PackagesTable tiers={tiers} hourlyPrice={fromHourly} />
      </Section>

      <Section tone="plain">
        <SectionHeading
          eyebrow="Already have your G1?"
          title="Private lessons, by the hour"
          lead={`Not everyone needs the full course. Book one hour at a time, from ${fromHourly}, whether you are working towards a road test or just want time behind the wheel with someone patient.`}
        />
        <HourlyLessons
          classes={lessonClasses.map((lessonClass) => ({
            licence: lessonClass.licence,
            heading: lessonClass.heading,
            audience: lessonClass.audience,
            hourlyPrice: lessonClass.hourlyPrice,
            skills: lessonClass.skills,
            gauge: lessonClass.gauge,
            // The same mapping lesson-packages.tsx uses for its enquiry links.
            slug: lessonClass.licence === "G2" ? "g2-lesson" : "g-lesson",
          }))}
          taxNote={LESSON_TAX_NOTE}
        />
        <Reveal delay={0.24}>
          <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/courses"
              className={cn(
                buttonVariants({ variant: "outline" }),
                "transition-transform duration-200 hover:-translate-y-0.5",
              )}
            >
              See all courses and lessons
            </Link>
            {/* The G1 prep card used to sit in this grid; the free practice
                test is the more useful pointer for someone not yet on a G1. */}
            {isFeatureEnabled("g1TestPrep") && (
              <p className="text-muted-foreground text-sm">
                No G1 yet?{" "}
                <Link
                  href="/g1-practice-test"
                  className="text-foreground underline underline-offset-4"
                >
                  Try our free G1 practice test
                </Link>
              </p>
            )}
          </div>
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
        Northline has no reviews to quote and inventing them was not an option.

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
