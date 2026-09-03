import Link from "next/link";

import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import {
  BDE_CORE,
  extraInCarHours,
  hasPrice,
  packageTiers,
  TAX_NOTE,
} from "@/config/content/packages";
import { cn } from "@/lib/utils";

/**
 * The Silver / Gold / Platinum comparison.
 *
 * ## The shared core is stated once, above the cards
 *
 * Ontario fixes BDE at forty hours and every approved school teaches the
 * identical curriculum, so putting "20 hours online, 10 in-car" inside each
 * card would present a regulatory constant as though Northline chose it — and
 * invite a reader to scan three columns looking for a difference that is not
 * there. It goes above, once, and the cards carry only what actually differs.
 *
 * ## Unpriced tiers render honestly
 *
 * The client has not set prices yet, so `price` is a placeholder sentinel. The
 * guard only throws on a public deploy, which means this component *will* be
 * asked to render a sentinel locally. It shows "Price on enquiry" and keeps the
 * card useful rather than printing REPLACE_WITH at a reviewer — and the same
 * for in-car hours, which are null until confirmed.
 *
 * That is deliberate: the page has to be reviewable before the numbers land, or
 * the numbers become a blocker for looking at anything at all.
 */
export function PackagesTable({ showHeading = true }: { showHeading?: boolean }) {
  return (
    <div>
      {showHeading && (
        <Reveal>
          <div className="max-w-2xl">
            <h2 className="text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
              BDE course packages
            </h2>
            <p className="text-muted-foreground mt-4 text-base leading-relaxed">
              Every package is the full MTO-approved Beginner Driver Education course — the same{" "}
              {BDE_CORE.totalHours} hours the Ministry requires, taught the same way. What changes
              between them is how much extra time you get behind the wheel and how much support you
              want on road-test day.
            </p>
          </div>
        </Reveal>
      )}

      {/* The shared core, stated once. */}
      <dl className="border-border bg-secondary text-secondary-foreground mt-8 grid gap-4 rounded-xl border p-6 sm:grid-cols-3">
        <div>
          <dt className="text-sm font-medium opacity-70">Online or in class</dt>
          <dd className="text-2xl font-semibold">{BDE_CORE.onlineHours} hours</dd>
        </div>
        <div>
          <dt className="text-sm font-medium opacity-70">Homework</dt>
          <dd className="text-2xl font-semibold">{BDE_CORE.homeworkHours} hours</dd>
        </div>
        <div>
          <dt className="text-sm font-medium opacity-70">One-on-one in-car</dt>
          <dd className="text-2xl font-semibold">{BDE_CORE.inCarHours} hours</dd>
        </div>
        <p className="text-sm opacity-80 sm:col-span-3">
          Included in all three packages, along with pickup and drop-off for in-car lessons. We file
          your completion with the Ministry, and graduates can take the G2 road test after{" "}
          {BDE_CORE.g2EligibilityMonths} months instead of 12.
        </p>
      </dl>

      <ul className="mt-8 grid gap-6 lg:grid-cols-3">
        {packageTiers.map((pack, index) => {
          const extra = extraInCarHours(pack);
          // The middle tier is the one most schools sell most of, and a
          // three-card row with nothing emphasised makes the reader do the
          // work of comparing from scratch.
          const featured = index === 1;

          return (
            <Reveal key={pack.tier} delay={index * 0.08} className="h-full">
              <li
                className={cn(
                  CARD_SURFACE,
                  "flex h-full flex-col p-6",
                  // The featured tier keeps its ring at rest. Without this the
                  // hover border colour would overwrite it and the emphasised
                  // card would look *less* emphasised under the pointer than
                  // beside it.
                  featured && "border-primary ring-primary/20 hover:border-primary ring-2",
                )}
              >
                <div className="flex items-baseline justify-between gap-3">
                  <h3 className="text-foreground text-xl font-semibold">{pack.name}</h3>
                  {featured && (
                    <span className="bg-primary text-primary-foreground rounded-full px-2.5 py-1 text-xs font-medium">
                      Most popular
                    </span>
                  )}
                </div>

                <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                  {pack.description}
                </p>

                <p className="text-foreground mt-5 flex items-baseline gap-1.5">
                  {hasPrice(pack) ? (
                    <>
                      <span className="text-3xl font-semibold tracking-tight">{pack.price}</span>
                      <span className="text-muted-foreground text-sm font-medium">{TAX_NOTE}</span>
                    </>
                  ) : (
                    <span className="text-muted-foreground text-lg font-medium">
                      Price on enquiry
                    </span>
                  )}
                </p>

                {/*
                  The whole inclusion list, not just the differences. A customer
                  reading one card should be able to see everything they get
                  without cross-referencing the other two.

                  `isUpgrade` items are the ones this tier adds, and they carry
                  the accent tick and full-strength text. That keeps the tier
                  comparison legible at a glance even though most of each list
                  is identical — which is the reason the shared core is also
                  still summarised once above this row.
                */}
                <ul className="mt-5 flex flex-1 flex-col gap-2 text-sm">
                  {pack.includes.map((item) => (
                    <li key={item.text} className="flex items-start gap-2">
                      <span
                        aria-hidden
                        /*
                          `text-foreground`, not `text-accent-foreground`: that
                          token exists to sit ON an accent background, and there
                          is none here. And not `text-accent` either — the brand
                          yellow on white is about 1.9:1, too faint to carry a
                          glyph this small even a decorative one. Dark is what
                          actually reads as emphasis beside the lighter ticks.
                        */
                        className={cn(
                          "mt-0.5 shrink-0",
                          item.isUpgrade ? "text-foreground" : "text-primary/60",
                        )}
                      >
                        {item.isUpgrade ? "★" : "✓"}
                      </span>
                      <span
                        className={
                          item.isUpgrade ? "text-foreground font-medium" : "text-muted-foreground"
                        }
                      >
                        {item.text}
                      </span>
                    </li>
                  ))}
                </ul>

                {extra !== null && extra > 0 && (
                  <p className="text-muted-foreground mt-4 text-xs">
                    {BDE_CORE.inCarHours + extra} hours in the car in total.
                  </p>
                )}

                <Link
                  href={`/book?package=${pack.tier}`}
                  className={cn(
                    buttonVariants({ variant: featured ? "default" : "outline" }),
                    "mt-6 w-full transition-transform duration-200 hover:-translate-y-0.5",
                  )}
                >
                  Enquire about {pack.name}
                </Link>
              </li>
            </Reveal>
          );
        })}
      </ul>

      <Reveal delay={0.24}>
        <p className="text-muted-foreground mt-6 text-sm">
          Not sure which is right for you? Send an enquiry and we&apos;ll talk it through — or call
          us and we&apos;ll walk you through the differences.
        </p>
      </Reveal>
    </div>
  );
}
