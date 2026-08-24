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
      <div className="max-w-2xl">
        <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
          How getting your licence works
        </h2>
        <p className="text-muted-foreground mt-4 text-base leading-relaxed">
          Ontario licences new drivers in stages. Here is the whole path, so you can see where
          you are and what comes next.
        </p>
      </div>

      <ol className="mt-10 grid gap-6 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.stage} className="border-border bg-card relative rounded-xl border p-6">
            <div className="flex items-center gap-3">
              <span
                aria-hidden
                className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-full text-sm font-semibold"
              >
                {step.stage}
              </span>
              {/*
                The step number is for screen readers only. Sighted users get
                the ordering from the G1/G2/G badges, which carry more meaning
                than "1, 2, 3" — but those badges are jargon to somebody who has
                never held an Ontario licence, so the ordinal is announced.
              */}
              <span className="sr-only">Step {index + 1}:</span>
              <h3 className="text-foreground text-lg font-semibold">{step.title}</h3>
            </div>
            <p className="text-muted-foreground mt-3 text-sm leading-relaxed">{step.body}</p>
          </li>
        ))}
      </ol>

      <p className="text-muted-foreground mt-6 text-sm">
        The Ministry requires an approved course to be finished within{" "}
        {BDE_CORE.completionWindowMonths} months of registering.
      </p>
    </div>
  );
}
