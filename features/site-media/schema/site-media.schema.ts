import { z } from "zod";

import { siteConfig } from "@/config/site.config";
import {
  MAX_HERO_IMAGES,
  MAX_HIDDEN_HERO_IMAGES,
  SITE_IMAGE_URL_PATTERN,
} from "@/lib/site-image-url";

/**
 * The logo the site shipped with, under /public: the emblem cropped from the
 * client's lockup (public/images/logo/northline-logo.jpg). What the header and
 * footer show until the admin saves a different one at /dashboard/media.
 * Removing it leaves the drawn "N" monogram.
 */
export const DEFAULT_LOGO = "/images/logo/emblem.png";

/** The hero images the site shipped with, from site.config.ts. */
export const DEFAULT_HERO_IMAGES: readonly string[] = siteConfig.business.heroImages;

/**
 * Which paths a saved list may contain: an uploaded image, or one of the
 * originals. Nothing else, so the form cannot be used to point the homepage at
 * an arbitrary address — next/image would throw on a remote URL anyway, which
 * would take the whole homepage down rather than one picture.
 */
function isAllowedSource(value: string): boolean {
  return (
    SITE_IMAGE_URL_PATTERN.test(value) ||
    DEFAULT_HERO_IMAGES.includes(value) ||
    value === DEFAULT_LOGO
  );
}

const source = z.string().refine(isAllowedSource, {
  message: "One of those images isn't one this site uploaded. Upload it again.",
});

export const siteMediaSchema = z
  .object({
    /** Shown on the homepage, in this order. */
    heroImages: z
      .array(source)
      .max(MAX_HERO_IMAGES, `The homepage shows at most ${MAX_HERO_IMAGES} hero images.`),
    /**
     * Kept but not shown, so an image can be taken off the homepage without
     * deleting the upload. Defaults to empty for a row saved before hiding
     * existed.
     */
    hiddenHeroImages: z
      .array(source)
      .max(
        MAX_HIDDEN_HERO_IMAGES,
        `You can keep at most ${MAX_HIDDEN_HERO_IMAGES} hidden images. Remove one first.`,
      )
      .default([]),
    /** Null means the admin removed the logo; the header shows the name alone. */
    logo: source.nullable(),
  })
  .refine(
    ({ heroImages, hiddenHeroImages }) => {
      // Across both lists: an image is either shown or hidden, never both.
      const all = [...heroImages, ...hiddenHeroImages];
      return new Set(all).size === all.length;
    },
    { message: "The same hero image is in the list twice." },
  );

export type SiteMedia = z.infer<typeof siteMediaSchema>;
