"use client";

import Image from "next/image";
import { motion, useReducedMotion } from "motion/react";
import { useEffect, useState } from "react";

import { cn } from "@/lib/utils";

type HeroSlideshowProps = {
  /** Paths under /public. The first is the one that loads eagerly. */
  images: string[];
  /** Seconds each photograph is held. */
  intervalSeconds?: number;
  sizes?: string;
  className?: string;
};

/**
 * The hero photographs, crossfading.
 *
 * Ported from the Golden Fork build. Its reasoning holds here unchanged:
 *
 * **It stops entirely under `prefers-reduced-motion`, showing only the first
 * image.** A large, slow, endlessly repeating crossfade behind text is exactly
 * what WCAG 2.2.2 exists for, and unlike a scroll reveal there is no user
 * action that ends it. So the timer never starts rather than being paused — a
 * stopped animation that can restart is not the same promise.
 *
 * **Every image is stacked and only opacity changes.** The obvious
 * implementation — mount the current one over a fixed base — flashes the base
 * image on every transition after the first, because for a moment neither the
 * outgoing nor the incoming photograph is opaque. Stacking them means the two
 * frames blend into each other and nothing else is ever visible between them.
 *
 * **A single image is a still, not a slideshow.** `shouldRotate` requires two,
 * so the timer never starts while Northline has one usable photograph — the
 * component is already correct for the day the rest arrive, and does nothing
 * strange in the meantime.
 */
export function HeroSlideshow({
  images,
  intervalSeconds = 5,
  sizes = "100vw",
  className,
}: HeroSlideshowProps) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);

  const shouldRotate = !reduceMotion && images.length > 1;

  useEffect(() => {
    if (!shouldRotate) return;

    const timer = setInterval(
      () => setIndex((current) => (current + 1) % images.length),
      intervalSeconds * 1000,
    );

    return () => clearInterval(timer);
  }, [shouldRotate, images.length, intervalSeconds]);

  if (images.length === 0) return null;

  return (
    <div className={cn("relative overflow-hidden", className)}>
      {images.map((src, i) => (
        <motion.div
          key={src}
          className="absolute inset-0"
          // The first frame is opaque from the start rather than animating in,
          // so the hero is a photograph on first paint instead of fading up
          // from black while somebody is trying to read the headline.
          initial={false}
          animate={{ opacity: i === index ? 1 : 0 }}
          transition={{ duration: 1.1, ease: "easeInOut" }}
        >
          <Image
            src={src}
            // Decorative. The headline over it carries the meaning, and a
            // description of the car read out before it would be noise.
            alt=""
            fill
            priority={i === 0}
            sizes={sizes}
            className="object-cover"
          />
        </motion.div>
      ))}
    </div>
  );
}
