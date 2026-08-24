import { Reveal } from "@/components/motion/reveal";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { BDE_CORE } from "@/config/content/packages";

/**
 * Ontario's graduated licence, as three steps.
 *
 * Worth a block of its own because it is the question this audience actually
 * arrives with. Most people looking at a driving school site are not comparing
 * curricula — they are trying to work out what the sequence is, how long it
 * takes, and where a course fits into it. A site that answers that before
 * selling anything earns the enquiry.
 *
 * ## Why this one gets a connecting line when nothing else does
 *
 * Numbered markers and connector rails are the standard decoration of a
 * "process" section, and usually they are exactly that — decoration laid over
 * content that has no order. Here the order is the content: G1 → G2 → G is a
 * legally defined progression, you cannot take them out of turn, and the whole
 * reason the section exists is that visitors do not know the sequence. So the
 * rail encodes something true, and it is the only place on the site that gets
 * one.
 *
 * It runs horizontally on desktop, behind the badges, and vertically on mobile
 * where the cards stack — the progression is real in both orientations and the
 * line should follow it rather than disappear at the breakpoint.
 *
 * `aria-hidden` on the rail: it is a picture of an ordering that the markup
 * already carries as an `<ol>`, and announcing it would be noise.
 *
 * Everything stated here is Ontario regulation, identical at every approved
 * school, so none of it is a claim about MegaCity that needs verifying.
 */

const STEPS = [
  {
    stage: "G1",
    title: "Pass the knowledge test",
    body: "A written test on road signs and the rules of the road. Once you have your G1 you can start learning to drive with a licensed instructor beside you.",
  },
  {
    stage: "G2",
    title: "Take the first road test",
    body: `The G2 road test covers everyday driving — intersections, lane changes, parking. Complete an approved BDE course and you can sit it after ${BDE_CORE.g2EligibilityMonths} months instead of the usual 12.`,
  },
  {
    stage: "G",
    title: "Take the full road test",
    body: "The G test adds highway driving — merging, lane discipline, and holding your nerve at speed. Passing it gives you a full licence with no restrictions.",
  },
] as const;

export function LicencePath() {
  return (
    <div>
      <Reveal>
        <div className="max-w-2xl">
          <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
            How getting your licence works
          </h2>
          <p className="text-muted-foreground mt-4 text-base leading-relaxed">
            Ontario licences new drivers in stages. Here is the whole path, so you can see where you
            are and what comes next.
          </p>
        </div>
      </Reveal>

      <div className="relative mt-10">
        {/*
          The rail. Sits behind the badges at their vertical centre on desktop
          (badges are size-11, so 1.375rem down), and behind their horizontal
          centre on mobile. Inset by half a column each side so it starts and
          ends at the first and last badge rather than running off the edge.
        */}
        <div
          aria-hidden
          className="via-primary/30 absolute top-0 bottom-0 left-[1.375rem] w-px bg-gradient-to-b from-transparent to-transparent md:top-[1.375rem] md:right-[16.6%] md:bottom-auto md:left-[16.6%] md:h-px md:w-auto md:bg-gradient-to-r"
        />

        <ol className="relative grid gap-6 md:grid-cols-3">
          {STEPS.map((step, index) => (
            <Reveal key={step.stage} delay={index * 0.08}>
              <li className={`${CARD_SURFACE} group h-full p-6`}>
                <div className="flex items-center gap-3">
                  <span
                    aria-hidden
                    className="bg-primary text-primary-foreground ring-background flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold ring-8 transition-transform duration-200 group-hover:scale-105"
                  >
                    {step.stage}
                  </span>
                  {/*
                    The step number is for screen readers only. Sighted users
                    get the ordering from the G1/G2/G badges and the rail, which
                    carry more meaning than "1, 2, 3" — but those badges are
                    jargon to somebody who has never held an Ontario licence, so
                    the ordinal is announced.
                  */}
                  <span className="sr-only">Step {index + 1}:</span>
                  <h3 className="text-foreground text-lg font-semibold">{step.title}</h3>
                </div>
                <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{step.body}</p>
              </li>
            </Reveal>
          ))}
        </ol>
      </div>

      <Reveal delay={0.24}>
        <p className="text-muted-foreground mt-6 text-sm">
          The Ministry requires an approved course to be finished within{" "}
          {BDE_CORE.completionWindowMonths} months of registering.
        </p>
      </Reveal>
    </div>
  );
}
