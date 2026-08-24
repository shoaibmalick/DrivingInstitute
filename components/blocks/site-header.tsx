"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { SiteConfig } from "@/config/schema/site.schema";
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
}: {
  business: SiteConfig["business"];
  nav: SiteConfig["nav"];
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
            `alt=""` on purpose. The business name sits right beside it as real
            text, so a described logo would make a screen reader announce the
            name twice. The mark is decoration; the text is the content.

            Rendered at 40px, sourced at 160px — the file is 4x so it stays
            crisp on a retina display without shipping the 1024px original.
          */}
          {/*
            The white tile is not decoration. The mark is navy line-art with a
            yellow road, so on any dark palette the navy disappears into the
            ground and all that survives is a floating yellow sliver — which is
            what the Midnight preset showed before this existed.

            A light backing is the standard fix and it needs no theme awareness:
            on the light palette it is white on white and imperceptible, and on
            a dark one it becomes a neat badge holding the mark at full
            contrast. `bg-white` deliberately rather than `bg-background`, since
            the whole point is that it does NOT follow the palette.

            The alternative — shipping a reversed mark and switching on the
            active preset — means threading the theme into this component for
            one image. Worth doing if the client ever wants the mark to sit
            bare on dark; not worth it to solve a contrast problem.
          */}
          <span className="flex shrink-0 items-center justify-center rounded-lg bg-white p-1 sm:p-1.5">
            <Image
              src="/images/brand/logo-mark.png"
              alt=""
              width={160}
              height={160}
              priority
              className="size-8 sm:size-9"
            />
          </span>
          <span className="flex flex-col leading-tight">
            <span className="text-foreground text-lg leading-none font-bold tracking-tight sm:text-xl">
              {business.name}
            </span>
            {/*
              The tagline doubles as the strapline. "Over 30 years in service"
              is the single most persuasive thing this business can say, and it
              costs nothing to say it in the one element on every page.

              Hidden on the narrowest phones: at 390px the name, the logo and
              the menu button already fill the row, and the name is what the
              client asked to be prominent.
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
