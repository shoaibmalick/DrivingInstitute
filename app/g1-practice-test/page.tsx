import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Section, SectionHeading } from "@/components/blocks/section";
import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { siteConfig } from "@/config/site.config";
import { G1Quiz, listPublicQuestions } from "@/features/g1-prep";
import { isFeatureEnabled } from "@/lib/features";
import { cn } from "@/lib/utils";

/** The question bank is edited in the dashboard, so it is read per request. */
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: `Free G1 practice test — ${siteConfig.business.name}`,
  description:
    "Free Ontario G1 knowledge-test practice: a 40-question mock test plus road-sign and rules-of-the-road practice with explanations, written from the official MTO Driver's Handbook.",
  alternates: { canonical: "/g1-practice-test" },
};

/** What the real test looks like, as most candidates describe it. */
const TEST_FACTS = [
  {
    figure: "40",
    title: "Multiple-choice questions",
    body: "Usually split into two sections: road signs, and rules of the road.",
  },
  {
    figure: "80%",
    title: "To pass each section",
    body: "Typically 16 of 20 in each. A perfect score on signs won't make up for a weak rules section.",
  },
  {
    figure: "16+",
    title: "Minimum age",
    body: "Bring original ID with your legal name and date of birth. You'll take a vision test too.",
  },
] as const;

export default async function G1PracticeTestPage() {
  // Gated at the route, not only in the nav: a disabled feature must be
  // unreachable, not merely unlinked.
  if (!isFeatureEnabled("g1TestPrep")) notFound();

  const questions = await listPublicQuestions();

  return (
    <main className="flex-1">
      <Section tone="plain" width="narrow">
        <h1 className="text-4xl font-semibold tracking-tight text-balance">
          Free G1 practice test
        </h1>
        <p className="text-muted-foreground mt-4 text-base leading-relaxed">
          Get ready for your Ontario G1 knowledge test. Take a full mock test, or practise road
          signs and the rules of the road one question at a time, with an explanation after every
          answer. It’s free and you don’t need an account.
        </p>
      </Section>

      <Section tone="muted">
        <SectionHeading
          eyebrow="About the test"
          title="What to expect at DriveTest"
          lead="The G1 knowledge test is multiple choice, and every question comes from what is in the MTO Driver's Handbook."
        />
        <ul className="mt-10 grid gap-6 md:grid-cols-3">
          {TEST_FACTS.map((fact) => (
            <li key={fact.title} className={cn(CARD_SURFACE, "h-full p-6")}>
              <p className="text-primary text-3xl font-semibold">{fact.figure}</p>
              <h3 className="text-foreground mt-2 text-lg font-semibold">{fact.title}</h3>
              <p className="text-muted-foreground mt-2 text-sm leading-relaxed">{fact.body}</p>
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="plain" id="practice">
        <SectionHeading
          eyebrow="Practice"
          title="Choose a test"
          lead="Every question is text only. On the real test, signs are shown as pictures; here each sign is described by its shape, colour and symbol, which is what you need to know to recognise it."
        />
        <div className="mt-10">
          <G1Quiz questions={questions} />
        </div>
        <p className="text-muted-foreground mt-10 max-w-3xl text-xs leading-relaxed">
          {siteConfig.business.name} wrote these practice questions from the Official MTO Driver’s
          Handbook. They are not official Ministry of Transportation test questions. Rules and
          penalties change, so check the current handbook on ontario.ca before your test.
        </p>
      </Section>

      <Section tone="ink">
        <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
          <div className="max-w-xl">
            <h2 className="text-3xl font-semibold tracking-tight text-balance">
              Want help getting ready?
            </h2>
            <p className="text-ink-muted mt-3 leading-relaxed">
              Our G1 knowledge-test preparation goes through the handbook with you, so you walk into
              DriveTest knowing the material rather than hoping you memorised it.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/book?lesson=g1-test-prep" className={buttonVariants({ size: "lg" })}>
              Enquire about G1 prep
            </Link>
            <Link
              href="/courses"
              className={cn(buttonVariants({ size: "lg", variant: "outline" }), BUTTON_ON_DARK)}
            >
              See all courses
            </Link>
          </div>
        </div>
      </Section>
    </main>
  );
}
