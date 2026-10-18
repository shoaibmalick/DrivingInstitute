"use client";

import { Check } from "lucide-react";
import {
  AnimatePresence,
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useTransform,
} from "motion/react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Reveal } from "@/components/motion/reveal";
import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";
import { buttonVariants } from "@/components/ui/button";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import { ChoicePills } from "@/components/ui/choice-pills";
import { cn } from "@/lib/utils";

/** One licence class as plain data, built on the server from lesson-packages.ts. */
export type HourlyClass = {
  licence: "G2" | "G";
  heading: string;
  audience: string;
  hourlyPrice: string;
  skills: string[];
  gauge: { label: string; speedKmh: number };
  /** The service slug `/book` preselects. */
  slug: string;
};

const MAX_HOURS = 10;
/** The dial runs 0 to 120 km/h, so a highway lesson sits short of the end. */
const DIAL_MAX = 120;

/**
 * The homepage's hourly lessons: a card per licence class, then a planner.
 *
 * Each card opens with a speedometer whose needle swings up to the kind of
 * road the lesson is on (town for G2, highway for G), then the skills tick off
 * like a road-test sheet. The planner below turns "one hour at a time" into
 * arithmetic the visitor can play with: pick a licence, drag the hours, and
 * the road and the total grow with it.
 *
 * Words are never part of the animation. Every number and skill is in the
 * text; the dial, the boxes and the dashes are decoration, and under reduced
 * motion they render finished.
 *
 * ## Prices come from the course catalogue
 *
 * The caller builds `classes` from `getCourseCatalog`, the same source the
 * courses page uses, so a rate saved at /dashboard/courses reaches both and
 * the two pages cannot quote different rates.
 */
export function HourlyLessons({ classes, taxNote }: { classes: HourlyClass[]; taxNote: string }) {
  const reduceMotion = useSafeReducedMotion();

  return (
    <div>
      <ul className="mt-10 grid gap-6 md:grid-cols-2">
        {classes.map((lessonClass, index) => (
          <Reveal as="li" key={lessonClass.licence} delay={index * 0.08} className="h-full">
            <LessonCard lessonClass={lessonClass} reduceMotion={reduceMotion} />
          </Reveal>
        ))}
      </ul>
      <Reveal delay={0.12}>
        <HourPlanner classes={classes} taxNote={taxNote} reduceMotion={reduceMotion} />
      </Reveal>
    </div>
  );
}

function LessonCard({
  lessonClass,
  reduceMotion,
}: {
  lessonClass: HourlyClass;
  reduceMotion: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const run = inView || reduceMotion;

  return (
    <div
      ref={ref}
      className={cn(
        CARD_SURFACE,
        "flex h-full flex-col p-6 transition-[border-color,transform] duration-200",
        "hover:border-primary motion-safe:hover:-translate-y-0.5",
      )}
    >
      <div className="flex items-center gap-5">
        <Speedometer speedKmh={lessonClass.gauge.speedKmh} run={run} reduceMotion={reduceMotion} />
        <div>
          <h3 className="text-foreground text-lg font-semibold">{lessonClass.heading}</h3>
          <p className="text-muted-foreground mt-0.5 text-sm">
            {lessonClass.gauge.label}, {lessonClass.gauge.speedKmh} km/h
          </p>
          <p className="text-foreground mt-1.5 text-2xl font-semibold tracking-tight">
            {lessonClass.hourlyPrice}
            <span className="text-muted-foreground ml-1 text-sm font-medium">/ hour</span>
          </p>
        </div>
      </div>

      <p className="text-muted-foreground mt-5 text-sm leading-relaxed">{lessonClass.audience}</p>

      {/* A road-test sheet: the boxes tick once the needle has settled. */}
      <ul className="mt-5 flex flex-1 flex-col gap-2.5 text-sm">
        {lessonClass.skills.map((skill, i) => (
          <li key={skill} className="flex items-center gap-2.5">
            <span
              aria-hidden
              className="border-input relative flex size-5 shrink-0 items-center justify-center rounded-sm border"
            >
              <motion.span
                className="bg-primary text-primary-foreground absolute -inset-px flex items-center justify-center rounded-sm"
                initial={false}
                animate={run ? { opacity: 1, scale: 1 } : { opacity: 0, scale: 0.4 }}
                transition={
                  reduceMotion
                    ? { duration: 0 }
                    : { delay: 0.6 + i * 0.12, type: "spring", stiffness: 500, damping: 22 }
                }
              >
                <Check className="size-3.5" strokeWidth={3} />
              </motion.span>
            </span>
            <span className="text-foreground">{skill}</span>
          </li>
        ))}
      </ul>

      <Link
        href={`/book?lesson=${lessonClass.slug}`}
        className={cn(
          buttonVariants({ variant: "outline" }),
          "mt-6 w-full transition-transform duration-200 hover:-translate-y-0.5",
        )}
      >
        Book a {lessonClass.licence} lesson
      </Link>
    </div>
  );
}

/** A point on the dial's arc, `speed` in km/h, at radius `r`. */
function dialPoint(speed: number, r: number) {
  const theta = Math.PI - (speed / DIAL_MAX) * Math.PI;
  // Rounded: the server and the browser disagree in the 15th decimal, and an
  // SVG attribute that differs at all is a hydration mismatch.
  const round = (n: number) => Math.round(n * 100) / 100;
  return { x: round(60 + r * Math.cos(theta)), y: round(62 - r * Math.sin(theta)) };
}

/**
 * A half-dial speedometer. The blue arc is drawn up to the speed, the needle
 * swings there on a spring (so it overshoots a touch, like a real one), and the
 * hub is the lane-line yellow.
 */
function Speedometer({
  speedKmh,
  run,
  reduceMotion,
}: {
  speedKmh: number;
  run: boolean;
  reduceMotion: boolean;
}) {
  const fraction = Math.min(speedKmh / DIAL_MAX, 1);
  const target = fraction * 180 - 90;

  // Start at the finished state so the server HTML is correct without JS;
  // drop to zero only once the client knows it may animate.
  const angle = useMotionValue(target);
  const drawn = useMotionValue(fraction);
  /*
   * The needle's rotation is written to the SVG `transform` attribute by hand.
   * Handing motion a transform turns it into a CSS transform, where
   * `rotate(a 60 62)` (rotate about the hub) is not valid, so the needle stayed
   * bolt upright. React renders the finished angle and never changes that prop
   * again, so it does not fight these writes.
   */
  const needleRef = useRef<SVGGElement>(null);
  useMotionValueEvent(angle, "change", (a) => {
    needleRef.current?.setAttribute("transform", `rotate(${a} 60 62)`);
  });

  useEffect(() => {
    if (reduceMotion) {
      angle.set(target);
      drawn.set(fraction);
      return;
    }
    if (!run) {
      angle.set(-90);
      drawn.set(0);
      return;
    }
    const a = animate(angle, target, { type: "spring", stiffness: 70, damping: 9 });
    const d = animate(drawn, fraction, { duration: 0.7, ease: "easeOut" });
    return () => {
      a.stop();
      d.stop();
    };
  }, [run, reduceMotion, angle, drawn, target, fraction]);

  const arc = "M 12 62 A 48 48 0 0 1 108 62";
  const ticks = Array.from({ length: DIAL_MAX / 20 + 1 }, (_, i) => i * 20);

  return (
    <svg aria-hidden viewBox="0 0 120 70" className="h-[70px] w-[120px] shrink-0">
      <path d={arc} fill="none" stroke="var(--muted)" strokeWidth={9} strokeLinecap="round" />
      <motion.path
        d={arc}
        fill="none"
        stroke="var(--primary)"
        strokeWidth={9}
        strokeLinecap="round"
        style={{ pathLength: drawn }}
      />
      {ticks.map((speed) => {
        const a = dialPoint(speed, 34);
        const b = dialPoint(speed, 39);
        return (
          <line
            key={speed}
            x1={a.x}
            y1={a.y}
            x2={b.x}
            y2={b.y}
            stroke="var(--muted-foreground)"
            strokeWidth={1.5}
            strokeLinecap="round"
          />
        );
      })}
      <g ref={needleRef} transform={`rotate(${target} 60 62)`}>
        <line
          x1={60}
          y1={62}
          x2={60}
          y2={24}
          stroke="var(--foreground)"
          strokeWidth={3}
          strokeLinecap="round"
        />
      </g>
      <circle
        cx={60}
        cy={62}
        r={5.5}
        fill="var(--accent)"
        stroke="var(--foreground)"
        strokeWidth={1.5}
      />
    </svg>
  );
}

/** "$55" to 55. Null when the copy is not a plain price, so no total is shown. */
function parsePrice(price: string): number | null {
  const match = price.match(/\d+(\.\d+)?/);
  return match ? Number(match[0]) : null;
}

/**
 * Pick a licence, drag the hours, read the total.
 *
 * The total is hours times the published hourly rate and nothing else: no
 * discount, no comparison with the packages. Below it, a pointer to the
 * road-test packages for the chosen licence, since lessons plus the car on
 * test day are priced as a bundle, not as hours times the rate. The BDE tiers
 * are deliberately not mentioned: they are a beginner course, not a block of
 * G2 or G lessons.
 */
function HourPlanner({
  classes,
  taxNote,
  reduceMotion,
}: {
  classes: HourlyClass[];
  taxNote: string;
  reduceMotion: boolean;
}) {
  const [licence, setLicence] = useState<HourlyClass["licence"]>(classes[0]?.licence ?? "G2");
  const [hours, setHours] = useState(4);
  const chosen = classes.find((c) => c.licence === licence) ?? classes[0];

  const rate = chosen ? parsePrice(chosen.hourlyPrice) : null;
  const total = rate === null ? null : rate * hours;

  const shownTotal = useMotionValue(total ?? 0);
  const totalText = useTransform(shownTotal, (v) => `$${Math.round(v)}`);
  useEffect(() => {
    if (total === null) return;
    if (reduceMotion) {
      shownTotal.set(total);
      return;
    }
    const controls = animate(shownTotal, total, { duration: 0.35, ease: "easeOut" });
    return () => controls.stop();
  }, [total, reduceMotion, shownTotal]);

  if (!chosen) return null;
  const hourWord = hours === 1 ? "hour" : "hours";

  return (
    <div className="border-border bg-card mt-8 rounded-lg border p-5 sm:p-6">
      <p className="text-foreground text-lg font-semibold">Plan your hours</p>

      <div className="mt-4 grid gap-6 md:grid-cols-[auto_1fr] md:items-start md:gap-10">
        <ChoicePills
          name="planner-licence"
          legend="Licence"
          options={classes.map((c) => ({ value: c.licence, label: c.licence }))}
          value={licence}
          onChange={setLicence}
        />

        <div>
          <label htmlFor="planner-hours" className="text-foreground text-sm font-medium">
            How many hours?
          </label>
          <input
            id="planner-hours"
            type="range"
            min={1}
            max={MAX_HOURS}
            step={1}
            value={hours}
            onChange={(event) => setHours(Number(event.target.value))}
            aria-valuetext={`${hours} ${hourWord}`}
            className="accent-primary mt-2 block min-h-11 w-full max-w-md cursor-pointer"
          />
          {/* The road grows a dash per hour as the slider moves. */}
          <div
            aria-hidden
            className="bg-muted flex h-2.5 w-fit items-center gap-1 rounded-full px-1.5"
          >
            <AnimatePresence initial={false}>
              {Array.from({ length: hours }, (_, i) => (
                <motion.span
                  key={i}
                  className="bg-accent block h-1 w-3 rounded-[1px]"
                  style={{ originX: 0 }}
                  initial={reduceMotion ? false : { opacity: 0, scaleX: 0, width: 0 }}
                  animate={{ opacity: 1, scaleX: 1, width: 12 }}
                  exit={reduceMotion ? undefined : { opacity: 0, scaleX: 0, width: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.18 }}
                />
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <div className="border-border mt-6 flex flex-wrap items-center justify-between gap-x-6 gap-y-4 border-t pt-5">
        <div>
          <output htmlFor="planner-hours" aria-live="polite" className="block">
            <span className="text-foreground text-base">
              {hours} {hourWord} of {chosen.licence}
              {total !== null && (
                <>
                  {" "}
                  × {chosen.hourlyPrice} ={" "}
                  <strong className="text-2xl font-semibold tracking-tight">
                    <motion.span aria-hidden>{totalText}</motion.span>
                    <span className="sr-only">${total}</span>
                  </strong>
                </>
              )}
            </span>
          </output>
          <p className="text-muted-foreground mt-1 text-xs">{taxNote}</p>
          <p className="text-muted-foreground mt-2 text-sm">
            Booking your road test too?{" "}
            <Link
              href={`/courses#${chosen.licence.toLowerCase()}`}
              className="text-foreground underline underline-offset-4"
            >
              See the {chosen.licence} road-test packages
            </Link>
            , which include our car on the day.
          </p>
        </div>
        <Link
          href={`/book?lesson=${chosen.slug}&hours=${hours}`}
          className={cn(
            buttonVariants({ size: "lg" }),
            "transition-transform duration-200 hover:-translate-y-0.5",
          )}
        >
          Book {hours} {hourWord} of {chosen.licence}
        </Link>
      </div>
    </div>
  );
}
