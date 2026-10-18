import { getSiteMediaState, SiteMediaEditor } from "@/features/site-media";
import { requireAdmin } from "@/lib/auth-guards";

export const dynamic = "force-dynamic";

/**
 * Hero images and logo, managed by the business. See features/site-media.
 */
export default async function MediaSettingsPage() {
  // Not left to proxy.ts alone, for the reasons given on the settings page.
  await requireAdmin();

  const { customised, ...media } = await getSiteMediaState();

  return (
    <div className="flex max-w-4xl flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          Hero images and logo
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          {customised
            ? "The website is showing the images you saved here."
            : "The website is showing the images it was set up with."}{" "}
          Uploads are checked and resized automatically, and the website changes when you save.
        </p>
      </div>
      <SiteMediaEditor media={media} customised={customised} />
    </div>
  );
}
