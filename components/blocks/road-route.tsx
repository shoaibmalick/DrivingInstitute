"use client";

import { BadgeCheck, CalendarClock, Car, PiggyBank } from "lucide-react";
import { motion, useMotionValueEvent, useScroll, useSpring, useTransform } from "motion/react";
import { useEffect, useRef, useState } from "react";

import { useSafeReducedMotion } from "@/components/motion/use-safe-reduced-motion";

import { cn } from "@/lib/utils";

/**
 * The icon is named by a key rather than passed as a component, because the
 * homepage is a Server Component and cannot hand a function to a client one.
 */
const ICONS = { approved: BadgeCheck, calendar: CalendarClock, savings: PiggyBank } as const;

export type RoadRouteItem = {
  title: string;
  body: string;
  icon: keyof typeof ICONS;
};

/** Where the road runs, measured from the badges themselves. */
type Geometry = {
  axis: "x" | "y";
  /** Badge-centre offset of the first stop along the axis, in px. */
  start: number;
  /** Distance from the first stop to the last, in px. */
  length: number;
  /** The road's position on the other axis (the badges' shared centre). */
  cross: number;
  /** Each stop as a fraction of the road, 0 to 1. */
  stops: number[];
};

const DASHES = {
  x: "repeating-linear-gradient(to right, var(--accent) 0 18px, transparent 18px 32px)",
  y: "repeating-linear-gradient(to bottom, var(--accent) 0 18px, transparent 18px 32px)",
};

/**
 * The homepage's first section: three things a BDE course gets you, laid out
 * as a road.
 *
 * The course is the route to a licence, so the section draws it literally. An
 * amber centre line paints itself along the road as you scroll, a small car
 * drives it, and each reason's sign lights up as the car reaches it. This is
 * the one piece of scroll-linked motion on the page; everything else only
 * fades in.
 *
 * Three decisions worth keeping:
 *
 * **The text is never part of the animation.** Titles and paragraphs are
 * plain, always-visible markup. Only the road, the car and the sign fill move,
 * so a scroll that never triggers anything still leaves every word readable.
 *
 * **The road is measured, not guessed.** It runs from the first badge's centre
 * to the last, whichever way the list is laid out: across on desktop, down the
 * left on a phone, where item heights vary with the copy and no fixed CSS
 * value lines up. The axis is read from where the badges actually are, so
 * there is no JS media query to disagree with the server render. Until it is
 * measured, no road is drawn rather than a misaligned one.
 *
 * **Reduced motion gets the finished picture.** Full centre line, every sign
 * lit, no car. Separate keys on the two branches, for the reason given in
 * components/motion/reveal.tsx: motion writes styles imperatively, and a
 * reused node would keep them.
 */
export function RoadRoute({ items }: { items: readonly RoadRouteItem[] }) {
  const listRef = useRef<HTMLUListElement>(null);
  const badgeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [geo, setGeo] = useState<Geometry | null>(null);
  const [reached, setReached] = useState(-1);
  // Hydration-safe: see the hook for why the bare motion hook is not enough.
  const reduceMotion = useSafeReducedMotion();

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    const measure = () => {
      const box = list.getBoundingClientRect();
      const centres = badgeRefs.current.flatMap((badge) => {
        if (!badge) return [];
        const r = badge.getBoundingClientRect();
        return [{ x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top }];
      });
      const first = centres[0];
      const last = centres[centres.length - 1];
      if (!first || !last || centres.length < 2) return setGeo(null);

      // Stacked badges differ in y; a row of them does not.
      const axis = Math.abs(last.y - first.y) > 1 ? "y" : "x";
      const other = axis === "x" ? "y" : "x";
      const length = last[axis] - first[axis];
      setGeo({
        axis,
        start: first[axis],
        length,
        cross: first[other],
        stops: centres.map((c) => (c[axis] - first[axis]) / length),
      });
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(list);
    return () => observer.disconnect();
  }, []);

  // 0 as the list's top edge enters the lower part of the screen, 1 once its
  // bottom has risen past the middle: the drive happens while it is in view.
  const { scrollYProgress } = useScroll({ target: listRef, offset: ["start 0.85", "end 0.6"] });
  // Smoothed, so a trackpad's uneven scroll events do not make the car judder.
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 24, restDelta: 0.001 });
  const carPosition = useTransform(progress, [0, 1], ["0%", "100%"]);

  useMotionValueEvent(progress, "change", (value) => {
    if (!geo) return;
    // The first sign lights as the car sets off, not before anyone scrolls.
    const lit = value < 0.005 ? -1 : geo.stops.filter((stop) => stop <= value + 0.01).length - 1;
    setReached(lit);
  });

  const lit = (index: number) => reduceMotion || index <= reached;

  return (
    <div className="relative mt-12">
      {geo && (
        <div
          aria-hidden
          className="absolute"
          style={
            geo.axis === "x"
              ? { left: geo.start, top: geo.cross - 4, width: geo.length, height: 8 }
              : { top: geo.start, left: geo.cross - 4, height: geo.length, width: 8 }
          }
        >
          {/* The road surface. */}
          <div className="bg-muted absolute inset-0 rounded-full" />
          {/* The centre line, painted up to wherever the car has got to. */}
          {reduceMotion ? (
            <div
              key="lane-static"
              className="absolute inset-0 m-auto"
              style={laneStyle(geo.axis)}
            />
          ) : (
            <motion.div
              key="lane-animated"
              className="absolute inset-0 m-auto"
              style={{
                ...laneStyle(geo.axis),
                [geo.axis === "x" ? "scaleX" : "scaleY"]: progress,
                originX: 0,
                originY: 0,
              }}
            />
          )}
          {/*
            The car runs underneath the signs, so at each stop it pulls in
            behind one and the sign lights up, rather than parking on top of
            it and hiding the icon.
          */}
          {!reduceMotion && (
            <motion.div
              key="car"
              className="bg-ink text-ink-foreground absolute flex size-9 items-center justify-center rounded-md shadow-md"
              style={{
                [geo.axis === "x" ? "left" : "top"]: carPosition,
                [geo.axis === "x" ? "top" : "left"]: "50%",
                x: "-50%",
                y: "-50%",
                rotate: geo.axis === "y" ? 90 : 0,
              }}
            >
              <Car className="size-5" strokeWidth={2.25} />
            </motion.div>
          )}
        </div>
      )}

      <ul ref={listRef} className="relative grid gap-10 md:grid-cols-3 md:gap-12">
        {items.map((item, index) => {
          const Icon = ICONS[item.icon];
          const on = lit(index);

          return (
            <li key={item.title} className="flex gap-5 md:flex-col md:gap-6">
              {/*
                The sign: an outline while the car is still on its way, then
                sign blue with the white keyline the licence path's plates use.
                The ring is the page colour, cutting the road around the sign.
              */}
              <motion.span
                aria-hidden
                ref={(node) => {
                  badgeRefs.current[index] = node;
                }}
                className={cn(
                  "ring-background relative z-10 flex size-14 shrink-0 items-center justify-center rounded-md border-2 ring-8 transition-colors duration-300",
                  on
                    ? "bg-primary text-primary-foreground border-primary shadow-[inset_0_0_0_2px_var(--primary),inset_0_0_0_4px_white]"
                    : "border-border bg-card text-muted-foreground",
                )}
                animate={on && !reduceMotion ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
              >
                <Icon className="size-6" strokeWidth={2} />
              </motion.span>
              <div>
                <h3 className="text-foreground text-xl font-bold">{item.title}</h3>
                <span
                  aria-hidden
                  className={cn(
                    "bg-primary mt-3 block h-1 rounded-full transition-[width] duration-500",
                    on ? "w-10" : "w-4",
                  )}
                />
                <p className="text-muted-foreground mt-3 text-base leading-relaxed">{item.body}</p>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** A 4px dashed centre line, centred in the 8px road. */
function laneStyle(axis: "x" | "y") {
  return axis === "x"
    ? { height: 4, backgroundImage: DASHES.x }
    : { width: 4, backgroundImage: DASHES.y };
}
