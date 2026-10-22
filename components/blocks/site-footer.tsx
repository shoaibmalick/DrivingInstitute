import Image from "next/image";
import Link from "next/link";
import { imageCredits } from "@/config/content/image-credits";
import type { SiteConfig } from "@/config/schema/site.schema";
import { isUploadedSiteImage } from "@/lib/site-image-url";

type SiteFooterProps = {
  business: SiteConfig["business"];
  /** As in SiteHeader: from getSiteMedia, null for the drawn monogram. */
  logo: string | null;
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
export function SiteFooter({ business, logo }: SiteFooterProps) {
  return (
    <footer className="border-border mt-auto border-t">
      <div className="mx-auto flex max-w-5xl flex-col gap-6 px-6 py-12 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          {/*
            The same emblem as the header, larger. See site-header.tsx for why
            it is the mark rather than the full lockup, and why the white tile
            does not follow the palette. The lockup's wordmark would just be
            the business name twice — it is already spelled out to the right.
          */}
          <span
            aria-hidden="true"
            className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white p-1"
          >
            {logo ? (
              <Image
                src={logo}
                unoptimized={isUploadedSiteImage(logo)}
                alt=""
                width={56}
                height={56}
                className="size-full object-contain"
              />
            ) : (
              <span className="text-primary text-3xl leading-none font-bold tracking-tight">N</span>
            )}
          </span>
          <div>
            <p className="text-foreground text-base font-semibold tracking-tight">
              {business.name}
            </p>
            <p className="text-muted-foreground mt-1 text-sm">
              {business.tagline}
              {business.address && ` · ${business.address.city}, ${business.address.state}`}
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
