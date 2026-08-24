"use client";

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
        <Link href="/" className="flex flex-col leading-tight" onClick={() => setOpen(false)}>
          <span className="text-foreground text-base font-semibold tracking-tight">
            {business.name}
          </span>
          {/*
            The tagline doubles as the strapline here. It is "Over 30 years in
            service", which is the single most persuasive thing this business
            can say, and it costs nothing to say it in the one element on every
            page.
          */}
          <span className="text-muted-foreground text-xs">{business.tagline}</span>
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
          <Link href="/book" className={buttonVariants({ size: "sm" })}>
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
