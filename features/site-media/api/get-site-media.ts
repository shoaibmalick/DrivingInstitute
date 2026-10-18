import { siteMediaService } from "@/server/services/siteMediaService";

import {
  DEFAULT_HERO_IMAGES,
  DEFAULT_LOGO,
  type SiteMedia,
  siteMediaSchema,
} from "../schema/site-media.schema";

export const DEFAULT_MEDIA: SiteMedia = {
  heroImages: [...DEFAULT_HERO_IMAGES],
  hiddenHeroImages: [],
  logo: DEFAULT_LOGO,
};

export type SiteMediaState = SiteMedia & {
  /** True when the admin's saved images are what the site is showing. */
  customised: boolean;
};

/**
 * The hero images and logo the site shows.
 *
 * The same fallback shape as getCourseCatalog: no row, a row that no longer
 * validates, or an unreachable database all mean the configured images. The
 * last matters most here, because this runs in the root layout — a failure
 * that threw would take down every page, not just the hero.
 */
export async function getSiteMediaState(): Promise<SiteMediaState> {
  try {
    const row = await siteMediaService.get();
    if (!row) return { ...DEFAULT_MEDIA, customised: false };

    const parsed = siteMediaSchema.safeParse({
      heroImages: row.heroImages,
      hiddenHeroImages: row.hiddenHeroImages,
      logo: row.logo,
    });
    if (!parsed.success) {
      console.error("[site-media] stored images are malformed; using config");
      return { ...DEFAULT_MEDIA, customised: false };
    }
    return { ...parsed.data, customised: true };
  } catch (error) {
    console.error("[site-media] could not read the images; using config", error);
    return { ...DEFAULT_MEDIA, customised: false };
  }
}

export async function getSiteMedia(): Promise<SiteMedia> {
  const { heroImages, hiddenHeroImages, logo } = await getSiteMediaState();
  return { heroImages, hiddenHeroImages, logo };
}
