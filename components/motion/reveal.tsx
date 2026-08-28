"use client";

import { motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  /**
   * Seconds to hold before starting. Stagger a row by passing `index * 0.06`
   * rather than animating the container, which would make the whole row wait
   * on the slowest item.
   */
  delay?: number;
  /** How far it travels, in pixels. Small on purpose — see below. */
  distance?: number;
  className?: string;
};

/**
 * Fade and rise as it enters the viewport.
 *
 * The only scroll-motion pattern on this site, deliberately. One well-behaved
 * effect repeated reads as considered; four different ones read as a demo.
 *
 * Three decisions worth keeping:
 *
 * **`prefers-reduced-motion` gets the finished state, not a shortened
 * animation.** The failure mode for scroll-reveal is not "it moved too much",
 * it is a reader who never sees the content because the trigger never fired.
 * Reduced motion returns a plain div with no animation attached at all.
 *
 * **`once: true`.** Re-animating on every scroll past is a page that never
 * settles, and it makes finding your place after scrolling up genuinely hard.
 *
 * **14px of travel, not 60.** Long slides look impressive in isolation and
 * feel slow when you are trying to read a price list. `amount: 0.15` starts it
 * as the element enters rather than waiting for it to be mostly on screen, so
 * nothing is still moving by the time your eye arrives.
 */
export function Reveal({ children, delay = 0, distance = 14, className }: RevealProps) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) return <div className={className}>{children}</div>;

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={{ duration: 0.5, delay, ease: [0.22, 1, 0.36, 1] }}
    >
      {children}
    </motion.div>
  );
}
