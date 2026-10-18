import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { CARD_SURFACE_INTERACTIVE } from "@/components/ui/card-surface";
import {
  bestValueHours,
  LESSON_TAX_NOTE,
  type LessonClass,
} from "@/config/content/lesson-packages";
import { cn } from "@/lib/utils";

/**
 * Private lesson pricing, as cards.
 *
 * ## What the cards are doing
 *
 * Each licence class leads with its hourly rate — the answer to "what does a
 * lesson cost", which is what most people arrive asking — and then shows the
 * road-test packages as a grid. The hour count is the largest thing on each
 * card because it is what the reader is choosing between; the price is what
 * they check second.
 *
 * The whole card is the link, not a button inside it. A pricing card with a
 * small "Enquire" target at the bottom makes people aim, and on a phone the
 * card is already thumb-sized. `CARD_SURFACE_INTERACTIVE` carries the focus
 * ring that this earns by being interactive.
 *
 * ## The badge is arithmetic, not a claim
 *
 * "Best value per hour" is computed from the published prices. The competitor
 * this pricing came from badges its three-hour option "Most Popular", which is
 * a statement about its own sales — Northline has no such data, and repeating
 * someone else's popularity claim would be inventing a fact. Cost per hour is
 * true by construction and re-derives itself if the prices change.
 */
function LessonClassBlock({ lessonClass, isLast }: { lessonClass: LessonClass; isLast: boolean }) {
  const best = bestValueHours(lessonClass.packages);

  return (
    <div id={lessonClass.licence.toLowerCase()} className="scroll-mt-24">
      <Reveal>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span
            aria-hidden
            // A licence plate in the road-sign style the package cards use.
            className="bg-primary text-primary-foreground flex size-10 shrink-0 items-center justify-center rounded-md text-sm font-extrabold shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_4px_white]"
          >
            {lessonClass.licence}
          </span>
          <h3 className="text-foreground text-2xl font-semibold tracking-tight">
            {lessonClass.heading}
          </h3>
        </div>
        <p className="text-muted-foreground mt-3 max-w-2xl text-sm leading-relaxed">
          {lessonClass.blurb}
        </p>
      </Reveal>

      {/* The hourly rate, set apart from the packages — see the note in
          config/content/lesson-packages.ts for why it is not a seventh card. */}
      <Reveal delay={0.06}>
        <div className="border-border bg-secondary text-secondary-foreground mt-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 rounded-xl border px-5 py-4">
          <div>
            <p className="text-sm font-medium">Just a lesson, no road test</p>
            <p className="mt-0.5 text-xs opacity-70">One hour, one-on-one.</p>
          </div>
          <p className="text-2xl font-semibold tracking-tight">
            {lessonClass.hourlyPrice}
            <span className="ml-1 text-sm font-medium opacity-70">/ hour</span>
          </p>
        </div>
      </Reveal>

      <Reveal delay={0.1}>
        <p className="text-muted-foreground mt-8 text-sm font-medium">
          Road-test packages — lesson time plus use of our car on the day
        </p>
      </Reveal>

      {/*
        Two columns even on the narrowest phone. Six cards per licence class in
        a single column pushed this page past 7,400px, and the cards are small
        enough to take it — an hour count, a price and one line of detail.
        Halving the scroll is worth more here than the extra breathing room,
        because the whole point of the grid is comparing the options against
        each other and a single column means only ever seeing one at a time.
      */}
      <ul className="mt-4 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3">
        {lessonClass.packages.map((pack, i) => {
          const isBest = pack.hours === best;

          return (
            // Rendered *as* the list item: a Reveal div between the <ul> and its
            // <li> is invalid markup that screen readers stop announcing as a list.
            <Reveal as="li" key={pack.hours} delay={0.12 + i * 0.05} className="h-full">
              <Link
                // The hours travel with the link, so the enquiry says which
                // package was chosen instead of just "a G2 lesson".
                href={`/book?lesson=${lessonClass.licence === "G2" ? "g2-lesson" : "g-lesson"}&hours=${pack.hours}`}
                className={cn(
                  CARD_SURFACE_INTERACTIVE,
                  "group flex h-full flex-col p-5",
                  isBest && "border-primary/50",
                )}
              >
                {/*
                    `flex-wrap` because at two columns on a 390px phone the card
                    is about 165px wide and the badge does not fit beside the
                    hour count — it was being clipped mid-word at the card edge.
                    Wrapping drops it onto its own line there and keeps it
                    inline everywhere wider.
                  */}
                <div className="flex flex-wrap items-start justify-between gap-x-2 gap-y-1.5">
                  <p className="text-primary text-3xl leading-none font-semibold tracking-tight">
                    {pack.hours}
                    <span className="text-muted-foreground ml-1 text-sm font-medium">
                      {pack.hours === 1 ? "hour" : "hours"}
                    </span>
                  </p>
                  {isBest && (
                    <span className="bg-accent text-accent-foreground shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold">
                      Best per hour
                    </span>
                  )}
                </div>

                <p className="text-foreground mt-4 text-2xl font-semibold tracking-tight">
                  {pack.price}
                </p>
                <p className="text-muted-foreground mt-1 text-xs">
                  Includes the car for your road test
                </p>

                <span className="text-primary mt-4 inline-flex items-center gap-1 text-sm font-medium">
                  Enquire
                  <span
                    aria-hidden
                    className="transition-transform duration-200 group-hover:translate-x-0.5"
                  >
                    →
                  </span>
                </span>
              </Link>
            </Reveal>
          );
        })}
      </ul>

      {isLast && (
        <Reveal delay={0.2}>
          <p className="text-muted-foreground mt-6 text-xs">{LESSON_TAX_NOTE}</p>
        </Reveal>
      )}
    </div>
  );
}

/** `lessonClasses` comes from `getCourseCatalog`, so dashboard prices show here. */
export function LessonPackages({ lessonClasses }: { lessonClasses: LessonClass[] }) {
  return (
    <div className="flex flex-col gap-16">
      {lessonClasses.map((lessonClass, index) => (
        <LessonClassBlock
          key={lessonClass.licence}
          lessonClass={lessonClass}
          isLast={index === lessonClasses.length - 1}
        />
      ))}

      <Reveal>
        <div className="border-border bg-card rounded-xl border p-6">
          <h3 className="text-foreground text-lg font-semibold">Not sure how many hours?</h3>
          <p className="text-muted-foreground mt-2 max-w-xl text-sm leading-relaxed">
            Most people do not know until they have driven with us once. Send an enquiry with
            whatever you are thinking and we will tell you honestly what we would recommend — or
            call and we will talk it through.
          </p>
          <Link
            href="/book"
            className={cn(
              buttonVariants(),
              "mt-5 transition-transform duration-200 hover:-translate-y-0.5",
            )}
          >
            Send an enquiry
          </Link>
        </div>
      </Reveal>
    </div>
  );
}
