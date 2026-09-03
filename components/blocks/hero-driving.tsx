import Link from "next/link";

import { HeroSlideshow } from "@/components/motion/hero-slideshow";
import { Reveal } from "@/components/motion/reveal";
import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import type { SiteConfig } from "@/config/schema/site.schema";
import { cn } from "@/lib/utils";

/**
 * The homepage hero.
 *
 * ## It still works with no photography
 *
 * The no-image state is the *designed* state rather than a fallback: a deep ink
 * band with the headline and the two actions, which reads as deliberate rather
 * than as a missing asset. That mattered while Northline had no images at all,
 * and it still matters — four of the five supplied photographs were unusable
 * (UK plates, a right-hand-drive car in Hong Kong, a third-party trademark, a
 * baked-in "Est. 2005" that contradicts the thirty-years claim), so the site
 * has to stay correct on one image and improve as more arrive.
 *
 * ## The h1 is the promise, not the business name
 *
 * The name is already the wordmark in the header. Repeating it as the page
 * heading would spend the one element search engines and screen readers weight
 * most on a word the visitor can already see.
 */
export function HeroDriving({ business }: { business: SiteConfig["business"] }) {
  const images = business.heroImages;
  const hasImage = images.length > 0;

  return (
    <section className="bg-ink text-ink-foreground relative isolate flex min-h-[70svh] items-end overflow-hidden">
      {hasImage && (
        <>
          <HeroSlideshow
            images={images}
            intervalSeconds={5}
            sizes="100vw"
            className="absolute inset-0 -z-10 h-full w-full"
          />
          {/*
            Bottom-weighted, because the text sits at the bottom. Light at the
            top so whatever is in the upper two-thirds of the photograph — the
            car, the instructor — survives; that is the part worth having.

            Two layers rather than one: the gradient carries the headline, and
            the flat wash underneath keeps contrast honest on a bright frame
            like a sunlit street, where a gradient alone leaves the smaller
            supporting line sitting on near-white sky.
          */}
          <div className="bg-ink/25 absolute inset-0 -z-10" />
          <div className="from-ink via-ink/55 absolute inset-0 -z-10 bg-gradient-to-t to-transparent" />
        </>
      )}

      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
        <Reveal>
          {/*
            Near-white, not the muted grey the rest of the ink sections use.
            Small uppercase text with wide tracking is the least legible thing
            on the page to begin with, and here it sits over the brightest part
            of the photograph — the sky — where the scrim is weakest because the
            gradient is bottom-weighted. At `ink-muted` it was legible on the
            no-image band and nearly invisible once a photograph went behind it.
          */}
          <p className="text-ink-foreground/90 text-xs font-semibold tracking-[0.14em] uppercase">
            {business.tagline}
          </p>
          <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
            Learn to drive with people who have been teaching it for three decades
          </h1>
          <p className="text-ink-foreground/85 mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
            MTO-approved Beginner Driver Education and private G2 and G lessons across the Greater
            Toronto Area and Durham Region. Calm, patient instruction in dual-control automatic
            cars.
          </p>
        </Reveal>

        <Reveal delay={0.12}>
          <div className="mt-8 flex flex-wrap items-center gap-3">
            <Link
              href="/book"
              className={cn(
                buttonVariants({ size: "lg" }),
                "transition-transform duration-200 hover:-translate-y-0.5",
              )}
            >
              Book a lesson
            </Link>
            {/*
              The phone number is the second action rather than a third link. A
              good share of this audience would simply rather ring, and burying
              that behind a contact page loses them.
            */}
            <a
              href={`tel:${business.phone}`}
              className={cn(
                buttonVariants({ size: "lg", variant: "outline" }),
                BUTTON_ON_DARK,
                "transition-transform duration-200 hover:-translate-y-0.5",
              )}
            >
              Call {business.phone}
            </a>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
