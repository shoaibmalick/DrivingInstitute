"use client";

import { Car } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import { Button, buttonVariants } from "@/components/ui/button";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { ChoicePills } from "@/components/ui/choice-pills";
import { cn } from "@/lib/utils";

/**
 * A package tier as plain data. `priced` is worked out on the server, so the
 * placeholder guard behind `hasPrice` never ships to the browser.
 */
export type PickerTier = {
  tier: "SILVER" | "GOLD" | "PLATINUM";
  name: string;
  description: string;
  price: string;
  priced: boolean;
  inCarHours: number | null;
  /** Hours beyond the BDE course's mandated ten, from `extraInCarHours`. */
  extraHours: number | null;
  roadTestVehicle: boolean | null;
  includes: { text: string; isUpgrade: boolean }[];
};

type Answer = "yes" | "no" | null;

const YES_NO = [
  { value: "yes", label: "Yes" },
  { value: "no", label: "No" },
] as const;

/**
 * Which tier the two answers point to.
 *
 * Students with their own car for the test get Silver whatever else they say:
 * the only tier with more hours also bundles the car, which they would be
 * paying for and not using. The result line tells them to add hours one at a
 * time instead, at the published hourly rate. No saving is claimed in either
 * direction.
 */
function matchTier(ownCar: Answer, extra: Answer): PickerTier["tier"] | null {
  if (ownCar === null || extra === null) return null;
  if (ownCar === "yes") return "SILVER";
  return extra === "yes" ? "PLATINUM" : "GOLD";
}

/**
 * The Silver / Gold / Platinum cards, with a two-question finder above them and
 * a road meter on each card.
 *
 * ## Two highlights, never at once
 *
 * Before the visitor answers, the `featured` tier carries Northline's "Most
 * popular" pill and ring, as it always has. Once both questions are answered,
 * the tier that fits lifts and says "Fits your answers" instead, and the
 * popular ring steps aside: two lit cards would leave the reader asking which
 * one the page means.
 *
 * ## The road meter shows the difference instead of describing it
 *
 * One yellow dash per in-car hour, at a fixed width, so Platinum's road is
 * visibly longer than the other two; Gold and Platinum end at a sign with the
 * car on it. That is the whole comparison between tiers, and it reads before a
 * word of the card does. The same dash and sign-plate look as the hour planner
 * and the lesson badges, so the sections read as one idea.
 *
 * The hour count is always in the text. Only the decoration animates, and
 * under reduced motion it renders finished.
 */
export function PackagePicker({
  tiers,
  taxNote,
  hourlyPrice,
  cardHeading,
  featured,
}: {
  tiers: PickerTier[];
  taxNote: string;
  /** Shown as "Most popular" until the finder has an answer. */
  featured?: PickerTier["tier"];
  /** The hourly rate, for the "own car and extra practice" answer. */
  hourlyPrice: string;
  /** One level below the section heading: h2 on /packages, h3 on the homepage. */
  cardHeading: "h2" | "h3";
}) {
  const [ownCar, setOwnCar] = useState<Answer>(null);
  const [extra, setExtra] = useState<Answer>(null);
  const reduceMotion = useSafeReducedMotion();
  const matched = matchTier(ownCar, extra);
  const match = tiers.find((t) => t.tier === matched) ?? null;
  const CardHeading = cardHeading;

  return (
    <div>
      <Reveal delay={0.04}>
        <div className="border-border bg-card mt-8 rounded-lg border p-5 sm:p-6">
          <p className="text-foreground text-lg font-semibold">Which package fits you?</p>
          <div className="mt-4 grid gap-5 md:grid-cols-2 md:gap-8">
            <ChoicePills
              name="finder-own-car"
              legend="Do you have a car to take your road test in?"
              options={YES_NO}
              value={ownCar}
              onChange={setOwnCar}
            />
            <ChoicePills
              name="finder-extra-practice"
              legend="Would you like extra practice before the test?"
              options={YES_NO}
              value={extra}
              onChange={setExtra}
            />
          </div>

          {/*
            Always mounted, so screen readers announce the result when it
            appears rather than missing a region that did not exist yet.
          */}
          <div aria-live="polite" className="min-h-0">
            {match && (
              <div className="border-border mt-5 flex flex-wrap items-center gap-x-4 gap-y-3 border-t pt-5">
                <p className="text-foreground text-sm leading-relaxed sm:text-base">
                  <strong className="font-semibold">{match.name}</strong> fits your answers:{" "}
                  {resultLine(match, extra === "yes", hourlyPrice)}
                </p>
                <div className="flex items-center gap-2">
                  <Link
                    href={`#package-${match.tier.toLowerCase()}`}
                    className={buttonVariants({ size: "sm" })}
                  >
                    See {match.name}
                  </Link>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setOwnCar(null);
                      setExtra(null);
                    }}
                  >
                    Start over
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </Reveal>

      <ul className="mt-8 grid gap-6 lg:grid-cols-3">
        {tiers.map((pack, index) => {
          const isMatch = pack.tier === matched;
          const isFeatured = matched === null && pack.tier === featured;

          return (
            <motion.li
              key={pack.tier}
              id={`package-${pack.tier.toLowerCase()}`}
              className="scroll-mt-28"
              animate={{ y: isMatch && !reduceMotion ? -6 : 0 }}
              transition={{ type: "spring", stiffness: 300, damping: 24 }}
            >
              <Reveal delay={index * 0.08} className="h-full">
                <div
                  className={cn(
                    CARD_SURFACE,
                    "relative flex h-full flex-col p-6 transition-[border-color,box-shadow,transform] duration-200",
                    "hover:border-primary motion-safe:hover:-translate-y-0.5",
                    isMatch && "border-primary ring-primary shadow-lg ring-2",
                    isFeatured && "border-primary ring-primary/20 ring-2",
                  )}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <CardHeading className="text-foreground text-xl font-semibold">
                      {pack.name}
                    </CardHeading>
                    <AnimatePresence mode="popLayout" initial={false}>
                      {isFeatured && (
                        <motion.span
                          key="popular"
                          className="bg-primary text-primary-foreground rounded-full px-2.5 py-1 text-xs font-medium"
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.7 }}
                          transition={{ type: "spring", stiffness: 400, damping: 20 }}
                        >
                          Most popular
                        </motion.span>
                      )}
                      {isMatch && (
                        <motion.span
                          key="fits"
                          className="bg-primary text-primary-foreground rounded-sm px-2 py-0.5 text-xs font-semibold"
                          initial={reduceMotion ? false : { opacity: 0, scale: 0.7 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={reduceMotion ? undefined : { opacity: 0, scale: 0.7 }}
                          transition={{ type: "spring", stiffness: 400, damping: 20 }}
                        >
                          Fits your answers
                        </motion.span>
                      )}
                    </AnimatePresence>
                  </div>

                  <p className="text-muted-foreground mt-3 text-sm leading-relaxed">
                    {pack.description}
                  </p>

                  {pack.inCarHours !== null && (
                    <HourRoad
                      hours={pack.inCarHours}
                      car={pack.roadTestVehicle === true}
                      reduceMotion={reduceMotion}
                    />
                  )}

                  <p className="text-foreground mt-5 flex items-baseline gap-1.5">
                    {pack.priced ? (
                      <>
                        <span className="text-3xl font-semibold tracking-tight">{pack.price}</span>
                        <span className="text-muted-foreground text-sm font-medium">{taxNote}</span>
                      </>
                    ) : (
                      <span className="text-muted-foreground text-lg font-medium">
                        Price on enquiry
                      </span>
                    )}
                  </p>

                  {/*
                    The whole inclusion list, not just the differences, so one
                    card can be read on its own. `isUpgrade` items are what the
                    tier adds; they get the dark star and full-strength text.
                    Dark rather than the brand yellow, which is about 1.9:1 on
                    white and too faint for a glyph this small.
                  */}
                  <ul className="mt-5 flex flex-1 flex-col gap-2 text-sm">
                    {pack.includes.map((item) => (
                      <li key={item.text} className="flex items-start gap-2">
                        <span
                          aria-hidden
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

                  {pack.extraHours !== null && pack.extraHours > 0 && (
                    <p className="text-muted-foreground mt-4 text-xs">
                      {pack.inCarHours} hours in the car in total.
                    </p>
                  )}

                  <Link
                    href={`/book?package=${pack.tier}`}
                    className={cn(
                      buttonVariants({ variant: isMatch || isFeatured ? "default" : "outline" }),
                      "mt-6 w-full transition-transform duration-200 hover:-translate-y-0.5",
                    )}
                  >
                    Enquire about {pack.name}
                  </Link>
                </div>
              </Reveal>
            </motion.li>
          );
        })}
      </ul>
    </div>
  );
}

function resultLine(pack: PickerTier, wantsExtra: boolean, hourlyPrice: string): string {
  const hours =
    pack.inCarHours === null
      ? "The full BDE course"
      : `The full BDE course with ${pack.inCarHours} in-car hours`;
  if (pack.roadTestVehicle) return `${hours}, and the car on test day.`;
  return wantsExtra
    ? `${hours}, and you take the test in your own car. Add more hours at ${hourlyPrice} each whenever you want them.`
    : `${hours}, and you take the test in your own car.`;
}

/**
 * The road meter: one dash per hour, painted in as the card scrolls into view,
 * then the car on its test-day sign for the tiers that include it.
 */
function HourRoad({
  hours,
  car,
  reduceMotion,
}: {
  hours: number;
  car: boolean;
  reduceMotion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.6 });
  const run = inView || reduceMotion;
  const step = reduceMotion ? 0 : 0.05;

  // Starts at the real value, so the server HTML and a page without JS show
  // the right number; it only drops to 0 to count up once motion is allowed.
  const count = useMotionValue(hours);
  const shown = useTransform(count, (v) => Math.round(v));
  useEffect(() => {
    if (reduceMotion) {
      count.set(hours);
      return;
    }
    if (!inView) {
      count.set(0);
      return;
    }
    const controls = animate(count, hours, { duration: hours * step + 0.2, ease: "easeOut" });
    return () => controls.stop();
  }, [inView, reduceMotion, hours, count, step]);

  return (
    <div ref={ref} className="mt-5">
      <div aria-hidden className="flex h-8 items-center gap-2">
        <div className="bg-muted flex h-2.5 items-center gap-1 rounded-full px-1.5">
          {Array.from({ length: hours }, (_, i) => (
            <motion.span
              key={i}
              className="bg-accent block h-1 w-3 rounded-[1px]"
              style={{ originX: 0 }}
              initial={false}
              animate={run ? { opacity: 1, scaleX: 1 } : { opacity: 0, scaleX: 0 }}
              transition={{ delay: i * step, duration: reduceMotion ? 0 : 0.2 }}
            />
          ))}
        </div>
        {car && (
          <motion.span
            className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-md shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_3.5px_white]"
            initial={false}
            animate={
              run
                ? { opacity: 1, scale: reduceMotion ? 1 : [0.6, 1.12, 1] }
                : { opacity: 0, scale: 0.6 }
            }
            transition={{ delay: hours * step + (reduceMotion ? 0 : 0.1), duration: 0.35 }}
          >
            <Car className="size-4" strokeWidth={2.25} />
          </motion.span>
        )}
      </div>
      <p className="mt-2 text-sm">
        <span className="text-foreground font-semibold">
          <motion.span aria-hidden>{shown}</motion.span>
          <span className="sr-only">{hours}</span> in-car hours
        </span>
        {car && <span className="text-muted-foreground"> + the car on test day</span>}
      </p>
    </div>
  );
}
