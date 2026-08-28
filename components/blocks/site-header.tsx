"use client";

import Link from "next/link";
import { useEffect, useId, useState } from "react";

import { buttonVariants } from "@/components/ui/button";
import type { SiteConfig } from "@/config/schema/site.schema";
import { cn } from "@/lib/utils";

type SiteHeaderProps = {
  business: SiteConfig["business"];
  nav: SiteConfig["nav"];
  /** The one emphasised action. Pass null for a header with no button. */
  cta?: { label: string; href: string } | null;
};

/**
 * A fragment link that still works from a page other than the homepage.
 *
 * `#booking` resolves against whatever page you are currently on, so a header
 * link to it does nothing at all on `/services` — the browser looks for that
 * id on the services page, does not find it, and stays put. Rewriting to
 * `/#booking` sends the visitor home and then to the section.
 *
 * Everything else is passed through untouched, so `/services`, `tel:` and an
 * absolute URL all behave as written.
 */
function resolveHref(href: string): string {
  return href.startsWith("#") ? `/${href}` : href;
}

/**
 * The header: wordmark, the nav from config, and one button.
 *
 * ## It renders `siteConfig.nav`, and that is the point
 *
 * Golden Fork's header hardcoded its links, which made `nav` in
 * `config/site.config.ts` decorative — it could be edited, reordered or
 * corrected and nothing on the page moved. That was discovered by fixing five
 * dead links in the config and watching the header carry on serving the old
 * ones. A client repo that has no header at all has the same problem in a
 * quieter form: the salon build shipped a nav config nothing read, including
 * two entries pointing at sections that did not exist.
 *
 * ## One button
 *
 * When everything is emphasised nothing is. The nav items are links; the
 * single action a business actually wants — book, reserve, enquire — is the
 * button, and the label comes from the caller because "Book an appointment" is
 * wrong for a restaurant and "Reserve" is wrong for a dentist.
 *
 * ## Solid, not transparent over the hero
 *
 * A header that floats transparently over a photograph and turns solid on
 * scroll needs a scroll listener, and it renders unreadable on every page that
 * has no hero behind it — `/services`, `/credits`, `/login` — unless it also
 * knows which page it is on, which a layout-level component does not. Solid
 * with a blur is readable everywhere on the first frame, needs no JavaScript
 * for its main job, and costs the hero about 64px.
 */
export function SiteHeader({ business, nav, cta }: SiteHeaderProps) {
  const [open, setOpen] = useState(false);
  const menuId = useId();

  // Escape closes the menu. A disclosure that can only be dismissed by finding
  // the toggle again is a trap for anyone navigating by keyboard.
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <header className="border-border bg-background/85 sticky top-0 z-40 border-b backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center gap-4 px-6 py-3">
        <Link
          href="/"
          className="text-foreground hover:text-primary focus-visible:ring-ring/50 rounded-sm text-base font-semibold tracking-tight transition-colors focus-visible:ring-3 focus-visible:outline-none sm:text-lg"
        >
          {business.name}
        </Link>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-6 md:flex">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={resolveHref(item.href)}
              className="text-muted-foreground hover:text-foreground focus-visible:ring-ring/50 rounded-sm text-sm transition-colors focus-visible:ring-3 focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
          {cta && (
            <Link href={resolveHref(cta.href)} className={cn(buttonVariants({ size: "sm" }))}>
              {cta.label}
            </Link>
          )}
        </nav>

        {/*
          The phone number is the mobile-first action for a local business, so
          it stays visible next to the toggle rather than being folded into the
          menu. `pointer-coarse:min-h-11` is the kit's touch-target rule.
        */}
        <div className="ml-auto flex items-center gap-1 md:hidden">
          <a
            href={`tel:${business.phone}`}
            className="text-muted-foreground hover:text-foreground pointer-coarse:min-h-11 focus-visible:ring-ring/50 inline-flex items-center rounded-md px-3 py-2 font-mono text-sm transition-colors focus-visible:ring-3 focus-visible:outline-none"
          >
            Call
          </a>
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={menuId}
            className="text-foreground pointer-coarse:min-h-11 pointer-coarse:min-w-11 focus-visible:ring-ring/50 inline-flex items-center justify-center rounded-md px-3 py-2 text-sm font-medium focus-visible:ring-3 focus-visible:outline-none"
          >
            {open ? "Close" : "Menu"}
          </button>
        </div>
      </div>

      {/*
        Rendered but hidden rather than unmounted, so the ids `aria-controls`
        points at exist whether or not the menu is open — an aria-controls
        naming an element that is not in the document is a broken reference,
        not a hidden one.
      */}
      <div
        id={menuId}
        hidden={!open}
        className="border-border bg-background border-t md:hidden"
      >
        <nav aria-label="Main" className="mx-auto flex max-w-6xl flex-col gap-1 px-6 py-4">
          {nav.map((item) => (
            <Link
              key={item.href}
              href={resolveHref(item.href)}
              onClick={() => setOpen(false)}
              className="text-foreground hover:bg-secondary focus-visible:ring-ring/50 -mx-2 rounded-md px-2 py-3 text-base transition-colors focus-visible:ring-3 focus-visible:outline-none"
            >
              {item.label}
            </Link>
          ))}
          {cta && (
            <Link
              href={resolveHref(cta.href)}
              onClick={() => setOpen(false)}
              className={cn(buttonVariants({ size: "lg" }), "mt-3 w-full")}
            >
              {cta.label}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
