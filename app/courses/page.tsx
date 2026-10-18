import type { Metadata } from "next";
import Link from "next/link";

import { LessonPackages } from "@/components/blocks/lesson-packages";
import { Reveal } from "@/components/motion/reveal";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { Section, SectionHeading } from "@/components/blocks/section";
import { buttonVariants } from "@/components/ui/button";
import { BDE_CORE } from "@/config/content/packages";
import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { type CourseCatalog, getCourseCatalog, parsePrice } from "@/features/course-catalog";
import { isFeatureEnabled } from "@/lib/features";

/** Prices are edited at /dashboard/courses, so they are read per request. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Courses and lessons — ${siteConfig.business.name}`,
  description:
    "The MTO-approved BDE course explained, plus private G2 and G lessons, G1 knowledge-test preparation, and corporate and fleet training.",
  alternates: { canonical: "/courses" },
};

/** What the forty hours are actually made of. Regulation, not our choice. */
const COURSE_BREAKDOWN = [
  {
    hours: BDE_CORE.onlineHours,
    title: "Online or in class",
    body: "Available both ways, so you can take whichever fits around school or work. Self-paced if you go online.",
  },
  {
    hours: BDE_CORE.homeworkHours,
    title: "Homework",
    body: "Structured work between sessions that consolidates what you have covered.",
  },
  {
    hours: BDE_CORE.inCarHours,
    title: "One-on-one in the car",
    body: "Private instruction with one of our certified instructors, in a dual-control automatic. Pickup and drop-off included.",
  },
] as const;

/**
 * The three ways in, with their starting prices.
 *
 * The labels are read from the course catalogue rather than typed, so a price
 * changed at /dashboard/courses changes here too. The prose stays copy: if the
 * shape of the offer changes, it needs rereading anyway.
 */
function waysToBook({ tiers, lessonClasses }: CourseCatalog) {
  const g2 = lessonClasses.find((lesson) => lesson.licence === "G2");
  // The cheapest package, as "$550.00+". Skipped rather than guessed when a
  // price is not a plain amount.
  const cheapestTier = tiers
    .map((tier) => ({ text: tier.price, amount: parsePrice(tier.price) }))
    .filter((price): price is { text: string; amount: number } => price.amount !== null)
    .sort((a, b) => a.amount - b.amount)[0]?.text;
  // The shortest road-test package: an hour of practice plus the car.
  const shortestRoadTest = [...(g2?.packages ?? [])].sort((a, b) => a.hours - b.hours)[0];

  return [
    {
      label: cheapestTier ? `${cheapestTier}+` : "",
      title: "The full BDE course",
      body: "The MTO-approved course from your G1 onwards, as one of three packages. The usual route for new drivers.",
      href: "/packages",
      cta: "See the packages",
    },
    {
      label: g2?.hourlyPrice ? `${g2.hourlyPrice}/hr` : "",
      title: "Lessons by the hour",
      body: "Single hours of G2 or G practice, booked when it suits you, for drivers who do not need the full course.",
      href: "#g2",
      cta: "See lesson prices",
    },
    {
      label: shortestRoadTest?.price ?? "",
      title: "With the road test",
      body: "Practice on the day plus use of our car for the test itself, so you sit it in the car you learned in.",
      href: "#g2",
      cta: "See road-test packages",
    },
  ];
}

export default async function CoursesPage() {
  const catalog = await getCourseCatalog();

  return (
    <main className="flex-1">
      <Section tone="plain">
        <div className="max-w-3xl">
          <h1 className="text-4xl font-semibold tracking-tight text-balance">
            Courses and lessons
          </h1>
          <p className="text-muted-foreground mt-4 text-base leading-relaxed">
            From the full MTO-approved Beginner Driver Education course to single hours behind the
            wheel, there is a way in wherever you are on the road to your licence.
          </p>
        </div>

        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {waysToBook(catalog).map((way, index) => (
            <Reveal
              as="li"
              key={way.title}
              delay={index * 0.08}
              className={`${CARD_SURFACE} group flex h-full flex-col p-6`}
            >
              <p className="text-primary text-3xl font-semibold tracking-tight">{way.label}</p>
              <h2 className="text-foreground mt-2 text-lg font-semibold">{way.title}</h2>
              <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
                {way.body}
              </p>
              <Link
                href={way.href}
                className="text-primary mt-4 inline-flex items-center gap-1 text-sm font-medium"
              >
                {way.cta}
                <span
                  aria-hidden
                  className="transition-transform duration-200 group-hover:translate-x-0.5"
                >
                  →
                </span>
              </Link>
            </Reveal>
          ))}
        </ul>
      </Section>

      <Section tone="muted">
        <SectionHeading
          eyebrow="The main course"
          title="MTO-approved Beginner Driver Education"
          lead={`Ontario sets the shape of this course, and it is the same ${BDE_CORE.totalHours} hours at every approved school in the province. What differs between schools is who teaches it and how well.`}
        />

        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {COURSE_BREAKDOWN.map((part, index) => (
            <Reveal
              as="li"
              key={part.title}
              delay={index * 0.08}
              className={`${CARD_SURFACE} h-full p-6`}
            >
              <p className="text-primary text-3xl font-semibold">{part.hours} hrs</p>
              <h3 className="text-foreground mt-2 text-lg font-semibold">{part.title}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{part.body}</p>
            </Reveal>
          ))}
        </ul>

        <div className={`${CARD_SURFACE} mt-8 p-6`}>
          <h3 className="text-foreground text-lg font-semibold">When you finish</h3>
          <ul className="text-muted-foreground mt-3 flex flex-col gap-2 text-sm leading-relaxed">
            <li>We file your completion with the Ministry of Transportation on your behalf.</li>
            <li>
              You can take your G2 road test after {BDE_CORE.g2EligibilityMonths} months instead of
              the standard 12.
            </li>
            <li>
              Many insurers offer a discount to graduates — how much, and whether it applies at all,
              depends on your insurer, so it is worth asking them directly.
            </li>
          </ul>
          <p className="text-muted-foreground mt-4 text-sm">
            The Ministry requires the course to be completed within{" "}
            {BDE_CORE.completionWindowMonths} months of registering.
          </p>
          <Link href="/packages" className={`${buttonVariants()} mt-6`}>
            See the three packages
          </Link>
        </div>
      </Section>

      <Section tone="plain">
        <SectionHeading
          eyebrow="By the hour"
          title="Private lessons"
          lead="Booked individually, for drivers who do not need the full course — or who want extra time before a test."
        />

        {/*
          Ordered by licence stage: G1 prep, then G2, then G. That is the order
          a visitor moves through in real life, and it is the order the licence
          path on the homepage teaches, so the two agree.

          Anything with published pricing is rendered by LessonPackages below.
          Only the offerings without a price live in this grid — currently just
          G1 knowledge-test preparation. Listing G2 and G here as well would
          repeat their descriptions immediately above their own priced sections.
        */}
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {services
            .filter((service) => service.slug === "g1-test-prep")
            .map((service, index) => (
              <Reveal
                as="li"
                key={service.slug}
                delay={index * 0.08}
                className={`${CARD_SURFACE} group h-full p-6`}
              >
                <h3 className="text-foreground text-lg font-semibold">{service.name}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                  {service.description}
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2">
                  <Link
                    href={`/book?lesson=${service.slug}`}
                    className={`${buttonVariants({ variant: "outline", size: "sm" })} transition-transform duration-200 group-hover:-translate-y-0.5`}
                  >
                    Enquire
                  </Link>
                  {isFeatureEnabled("g1TestPrep") && (
                    <Link
                      href="/g1-practice-test"
                      className="text-primary text-sm font-medium underline-offset-4 hover:underline"
                    >
                      Free practice test
                    </Link>
                  )}
                </div>
              </Reveal>
            ))}
        </ul>

        <div className="mt-14">
          <LessonPackages lessonClasses={catalog.lessonClasses} />
        </div>
      </Section>

      <Section tone="muted">
        <SectionHeading
          eyebrow="Also available"
          title="Corporate and fleet training"
          lead="We work with organisations training staff who drive for work. Tell us what you need and we will put together a programme for it."
        />
        <Link href="/book" className={`${buttonVariants()} mt-6`}>
          Get in touch
        </Link>
      </Section>
    </main>
  );
}
