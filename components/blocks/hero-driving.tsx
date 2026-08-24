import Image from "next/image";
import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";
import { BUTTON_ON_DARK } from "@/components/ui/button-on-dark";
import type { SiteConfig } from "@/config/schema/site.schema";
import { cn } from "@/lib/utils";

/**
 * The homepage hero.
 *
 * ## It has to work with no photography
 *
 * MegaCity has supplied no images yet, and might not for a while. A hero that
 * only looks right once four photographs arrive would mean the site is
 * unreviewable until then — so the no-image state is the *designed* state, not
 * a fallback: a deep ink band with the headline and the two actions, which
 * reads as deliberate rather than as a missing asset.
 *
 * When images do arrive they slot in behind the same layout. The scrim and the
 * text position are already built for them, which is why the copy sits at the
 * bottom third and the gradient is weighted the same way.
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
          {/*
            `priority` because this is the LCP element on the most-visited page
            — without it Next lazy-loads it and the largest paint waits on a
            second round trip. `sizes="100vw"` because it is full-bleed at every
            width, and getting that wrong makes the browser download the
            desktop image on a phone.
          */}
          <Image
            src={images[0]}
            alt=""
            fill
            priority
            sizes="100vw"
            className="absolute inset-0 -z-10 h-full w-full object-cover"
          />
          {/*
            Bottom-weighted, because the text sits at the bottom. Light at the
            top so whatever is in the upper two-thirds of the photograph — the
            car, the instructor — survives; that is the part worth having.
          */}
          <div className="from-ink/90 via-ink/40 absolute inset-0 -z-10 bg-gradient-to-t to-transparent" />
        </>
      )}

      <div className="mx-auto w-full max-w-6xl px-6 py-20 sm:py-28">
        <p className="text-ink-muted text-xs font-semibold tracking-[0.14em] uppercase">
          {business.tagline}
        </p>
        <h1 className="mt-4 max-w-3xl text-4xl leading-[1.08] font-semibold tracking-tight text-balance sm:text-5xl lg:text-6xl">
          Learn to drive with people who have been teaching it for three decades
        </h1>
        <p className="text-ink-muted mt-5 max-w-xl text-base leading-relaxed sm:text-lg">
          MTO-approved Beginner Driver Education and private G2 and G lessons across the Greater
          Toronto Area and Durham Region. Calm, patient instruction in dual-control automatic cars.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/book" className={buttonVariants({ size: "lg" })}>
            Book a lesson
          </Link>
          {/*
            The phone number is the second action rather than a third link. A
            good share of this audience would simply rather ring, and burying
            that behind a contact page loses them.
          */}
          <a
            href={`tel:${business.phone}`}
            className={cn(buttonVariants({ size: "lg", variant: "outline" }), BUTTON_ON_DARK)}
          >
            Call {business.phone}
          </a>
        </div>
      </div>
    </section>
  );
}
