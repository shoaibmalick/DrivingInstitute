"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth-guards";
import { siteImageService } from "@/server/services/siteImageService";
import { siteMediaService } from "@/server/services/siteMediaService";

import { siteMediaSchema } from "../schema/site-media.schema";

export type SiteMediaActionResult = { ok: true; message: string } | { ok: false; error: string };

/**
 * Best-effort, as in saveTeamAction: the save already succeeded, and failing
 * the action because a cleanup query errored would report a lost change that
 * in fact went through.
 */
async function sweep(referenced: string[]) {
  await siteImageService.deleteUnreferencedImages(referenced).catch((error) => {
    console.error("[site-media] could not sweep unreferenced images", error);
  });
}

/**
 * Make the given hero list and logo live. Revalidates from the root layout,
 * because the logo is in the header and footer of every page.
 */
export async function saveSiteMediaAction(input: unknown): Promise<SiteMediaActionResult> {
  await requireAdmin();

  const parsed = siteMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Some of those images aren't valid.",
    };
  }

  const { heroImages, hiddenHeroImages, logo } = parsed.data;
  await siteMediaService.save(parsed.data);
  // Hidden images are referenced too: that is the whole difference between
  // hiding an image and removing it, which lets the sweep delete the upload.
  await sweep([...heroImages, ...hiddenHeroImages, ...(logo ? [logo] : [])]);
  revalidatePath("/", "layout");

  const count = heroImages.length;
  const hidden = hiddenHeroImages.length > 0 ? ` (${hiddenHeroImages.length} hidden)` : "";
  return {
    ok: true,
    message: `Saved. The homepage now shows ${count} hero image${count === 1 ? "" : "s"}${hidden}${
      logo ? "" : ", and no logo"
    }.`,
  };
}

/** Back to the images the site shipped with. Uploads are swept after the grace period. */
export async function resetSiteMediaAction(): Promise<SiteMediaActionResult> {
  await requireAdmin();

  await siteMediaService.reset();
  await sweep([]);
  revalidatePath("/", "layout");

  return { ok: true, message: "Restored. The site is showing its original images again." };
}
