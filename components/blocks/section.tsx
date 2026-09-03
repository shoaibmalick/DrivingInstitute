import type { ReactNode } from "react";

import { Reveal } from "@/components/motion/reveal";
import { cn } from "@/lib/utils";

/**
 * A page section, with the vertical rhythm decided once.
 *
 * Northline's pages are mostly bands of content stacked on each other, and
 * before this existed each one carried its own `py-16 sm:py-24 px-6 max-w-6xl
 * mx-auto` — which is four numbers to get wrong per section, and they did
 * drift. Deciding it here means a spacing change is one edit rather than
 * fourteen.
 *
 * `tone` covers the three backgrounds the design uses, and nothing else. A
 * fourth would need a reason.
 */
type SectionProps = {
  children: ReactNode;
  /**
   * `plain` — page background.
   * `muted` — a pale wash, to separate a band from its neighbours.
   * `ink`   — the full-bleed dark band used as a page anchor.
   */
  tone?: "plain" | "muted" | "ink";
  /** Narrower measure for text-heavy sections; prose gets unreadable wide. */
  width?: "default" | "narrow";
  id?: string;
  className?: string;
};

const TONE_CLASS = {
  plain: "bg-background text-foreground",
  muted: "bg-secondary text-secondary-foreground",
  ink: "bg-ink text-ink-foreground",
} as const;

const WIDTH_CLASS = {
  default: "max-w-6xl",
  narrow: "max-w-3xl",
} as const;

export function Section({
  children,
  tone = "plain",
  width = "default",
  id,
  className,
}: SectionProps) {
  return (
    <section id={id} className={cn(TONE_CLASS[tone], className)}>
      <div className={cn("mx-auto px-6 py-16 sm:py-24", WIDTH_CLASS[width])}>{children}</div>
    </section>
  );
}

/**
 * A section's heading and its standfirst.
 *
 * Separate from Section so a section can have two of them, or none — a
 * comparison table does not always want a heading above it.
 */
export function SectionHeading({
  eyebrow,
  title,
  lead,
  align = "left",
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  align?: "left" | "center";
}) {
  // The Reveal lives here rather than at each call site: every heading on the
  // site should behave identically, and wrapping them one page at a time is how
  // the eighth one ends up static.
  return (
    <Reveal className={cn("max-w-2xl", align === "center" && "mx-auto text-center")}>
      {eyebrow && (
        <p className="text-primary/80 text-xs font-semibold tracking-[0.14em] uppercase">
          {eyebrow}
        </p>
      )}
      <h2 className="mt-2 text-3xl font-semibold tracking-tight text-balance sm:text-4xl">
        {title}
      </h2>
      {lead && <p className="mt-4 text-base leading-relaxed opacity-80">{lead}</p>}
    </Reveal>
  );
}
