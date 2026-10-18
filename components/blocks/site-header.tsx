"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { SiteConfig } from "@/config/schema/site.schema";
import { isUploadedSiteImage } from "@/lib/site-image-url";
import { cn } from "@/lib/utils";

/**
 * The site header.
 *
 * The kit has no header at all — its marketing page is a single scroll with
 * anchor links, which stops working the moment a client has real pages. Golden
 * Fork added one for the same reason.
 *
 * A client component because of the mobile disclosure. The nav itself is
 * config, so the only state here is open/closed.
 */
export function SiteHeader({
  business,
  nav,
  logo,
}: {
  business: SiteConfig["business"];
  nav: SiteConfig["nav"];
  /**
   * From getSiteMedia, so the admin can upload one at /dashboard/media. Null
   * means none was uploaded, and the drawn monogram shows instead.
   */
  logo: string | null;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  return (
    <header className="border-border bg-background/95 sticky top-0 z-50 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-6 py-3">
        <Link
          href="/"
          className="flex items-center gap-2.5 focus-visible:outline-none"
          onClick={() => setOpen(false)}
        >
          {/*
            A drawn monogram rather than an image file.

            This repo inherited a real driving school's logo lockup, which came
            out with the rest of that business's identity — a rebrand that
            leaves the logo behind has not rebranded anything a visitor sees.
            What replaces it is set in the site's own type, so there is no
            asset to keep in sync with the palette and nothing to go missing.

            The white tile survives the swap and is still not decoration. It
            holds the mark at full contrast on the Midnight preset, where a
            navy glyph on a navy band would otherwise disappear. `bg-white`
            deliberately rather than `bg-background`, since the whole point is
            that it does NOT follow the palette — which is also why the letter
            is `text-primary` and not `text-foreground`.

            `aria-hidden` for the same reason the old `alt=""` was there: the
            business name sits beside it as real text, and a screen reader
            announcing "N Northline Driving School" is noise.

            An uploaded logo (/dashboard/media) takes the monogram's place on
            the same tile.
          */}
          <span
            aria-hidden="true"
            className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white sm:size-11"
          >
            {logo ? (
              <Image
                src={logo}
                unoptimized={isUploadedSiteImage(logo)}
                alt=""
                width={44}
                height={44}
                priority
                className="size-full object-contain"
              />
            ) : (
              <span className="text-primary text-xl leading-none font-bold tracking-tight sm:text-2xl">
                N
              </span>
            )}
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-foreground text-lg leading-none font-bold tracking-tight sm:text-xl">
              {business.name}
            </span>
            {/*
              The tagline doubles as the strapline. "Over 30 years in service"
              is the single most persuasive thing this business can say, and it
              costs nothing to say it in the one element on every page.

              Hidden on the narrowest phones: at 390px the name, the mark and
              the menu button already fill the row, and the name is the half
              that has to survive the trim.
            */}
            <span className="text-muted-foreground mt-0.5 hidden text-xs sm:inline">
              {business.tagline}
            </span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "text-sm font-medium transition-colors",
                pathname === item.href
                  ? "text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          {/*
            The phone number is a link at every width, and on mobile it is the
            most likely action on the page — a nervous parent phones, they do
            not fill in a form.
          */}
          <a
            href={`tel:${business.phone}`}
            className="text-foreground hidden text-sm font-medium sm:inline"
          >
            {business.phone}
          </a>
          {/*
            Hidden on phones, where MobileActionBar already carries a Book
            button pinned to the bottom of every screen. Two of the same action
            in one viewport is clutter, and dropping this one is what buys the
            room for the larger business name beside the logo.
          */}
          {/*
            `cn`, not a template string. buttonVariants' base classes already
            contain `inline-flex`, so interpolating "hidden" beside it leaves
            two display utilities in one class list and CSS source order decides
            — which it did, in favour of inline-flex, so the button kept showing
            on phones. tailwind-merge drops the loser.
          */}
          <Link
            href="/book"
            className={cn(buttonVariants({ size: "sm" }), "hidden sm:inline-flex")}
          >
            Book a lesson
          </Link>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls="site-nav-mobile"
            className="border-border text-foreground rounded-lg border px-2.5 py-1.5 text-sm md:hidden"
          >
            <span className="sr-only">{open ? "Close menu" : "Open menu"}</span>
            <span aria-hidden>{open ? "✕" : "☰"}</span>
          </button>
        </div>
      </div>

      {open && (
        <nav id="site-nav-mobile" className="border-border border-t md:hidden">
          <ul className="mx-auto flex max-w-6xl flex-col px-6 py-2">
            {nav.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="text-foreground block py-2.5 text-sm font-medium"
                >
                  {item.label}
                </Link>
              </li>
            ))}
            <li>
              <a
                href={`tel:${business.phone}`}
                className="text-muted-foreground block py-2.5 text-sm font-medium"
              >
                Call {business.phone}
              </a>
            </li>
          </ul>
        </nav>
      )}
    </header>
  );
}
