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
      <div className="mx-auto flex max-w-5xl flex-col gap-3 px-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground text-sm">
          © {new Date().getFullYear()} {business.name}. All rights reserved.
        </p>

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
