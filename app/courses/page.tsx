import type { Metadata } from "next";
import Link from "next/link";

import { LessonPackages } from "@/components/blocks/lesson-packages";
import { LicencePath } from "@/components/blocks/licence-path";
import { Reveal } from "@/components/motion/reveal";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { Section, SectionHeading } from "@/components/blocks/section";
import { buttonVariants } from "@/components/ui/button";
import { BDE_CORE } from "@/config/content/packages";
import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";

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

export default function CoursesPage() {
  return (
    <main className="flex-1">
      <Section tone="plain" width="narrow">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">Courses and lessons</h1>
        <p className="text-muted-foreground mt-4 text-base leading-relaxed">
          From the full MTO-approved Beginner Driver Education course to single hours behind the
          wheel, there is a way in wherever you are on the road to your licence.
        </p>
      </Section>

      <Section tone="muted">
        <SectionHeading
          eyebrow="The main course"
          title="MTO-approved Beginner Driver Education"
          lead={`Ontario sets the shape of this course, and it is the same ${BDE_CORE.totalHours} hours at every approved school in the province. What differs between schools is who teaches it and how well.`}
        />

        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {COURSE_BREAKDOWN.map((part, index) => (
            <Reveal key={part.title} delay={index * 0.08} className="h-full">
              <li className={`${CARD_SURFACE} h-full p-6`}>
                <p className="text-primary text-3xl font-semibold">{part.hours} hrs</p>
                <h3 className="text-foreground mt-2 text-lg font-semibold">{part.title}</h3>
                <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{part.body}</p>
              </li>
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
              <Reveal key={service.slug} delay={index * 0.08} className="h-full">
                <li className={`${CARD_SURFACE} group h-full p-6`}>
                  <h3 className="text-foreground text-lg font-semibold">{service.name}</h3>
                  <p className="text-muted-foreground mt-2 text-sm leading-relaxed">
                    {service.description}
                  </p>
                  <Link
                    href={`/book?lesson=${service.slug}`}
                    className={`${buttonVariants({ variant: "outline", size: "sm" })} mt-4 transition-transform duration-200 group-hover:-translate-y-0.5`}
                  >
                    Enquire
                  </Link>
                </li>
              </Reveal>
            ))}
        </ul>

        <div className="mt-14">
          <LessonPackages />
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

      <Section tone="plain">
        <LicencePath />
      </Section>
    </main>
  );
}
