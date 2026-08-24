import Image from "next/image";
import Link from "next/link";
import { imageCredits } from "@/config/content/image-credits";
import type { SiteConfig } from "@/config/schema/site.schema";

type SiteFooterProps = {
  business: SiteConfig["business"];
};

/**
 * Deliberately plain. Its job in the kit is to exist — to close the page and,
 * more importantly, to carry the image credits link, since a CC BY licence
 * requires that credit be reachable by visitors rather than buried in the repo.
 *
 * Clients with their own visual identity are expected to replace this outright
 * (see "Template vs Client Repo" — presentation diverges). If you do, keep the
 * credits link.
 */
export function SiteFooter({ business }: SiteFooterProps) {
  return (
    <footer className="border-border mt-auto border-t">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/*
            The full lockup here rather than the bare mark: the footer is the
            one place with room for the stacked wordmark, and it is where a
            visitor who has scrolled the whole page confirms who they have been
            reading about. `alt=""` again — the name is spelled out beside it.
          */}
          {/* Same white tile as the header, for the same reason — the lockup's
              navy wordmark vanishes on a dark palette. See site-header.tsx. */}
          <span className="flex shrink-0 items-center justify-center rounded-lg bg-white p-2">
            <Image
              src="/images/brand/logo-full.png"
              alt=""
              width={349}
              height={332}
              className="h-14 w-auto"
            />
          </span>
          <div>
            <p className="text-foreground text-base font-semibold tracking-tight">
              {business.name}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {business.tagline} · {business.address.city}, {business.address.state}
            </p>
            <p className="text-muted-foreground mt-2 text-sm">
              © {new Date().getFullYear()} {business.name}. All rights reserved.
            </p>
          </div>
        </div>

        {/* Hidden while there is nothing to credit — /credits 404s in that
            case, and a link to a 404 is worse than no link. */}
        {imageCredits.length > 0 && (
          <Link
            href="/credits"
            className="text-muted-foreground hover:text-foreground w-fit text-sm underline underline-offset-4 transition-colors"
          >
            Image credits
          </Link>
        )}
      </div>
    </footer>
  );
}
