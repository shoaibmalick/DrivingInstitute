import { prisma } from "@/lib/prisma";

/**
 * Which hero images and logo the site shows. Storage only: the feature
 * (features/site-media) validates the paths on the way in and on the way out.
 *
 * Like courseCatalogService, an absent row is meaningful — it means "show the
 * configured images" — so `get` is a plain read and `reset` deletes the row.
 */

/** Same structural check as siteSettingsService, for the same reason. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

export type SaveSiteMediaInput = {
  heroImages: string[];
  hiddenHeroImages: string[];
  logo: string | null;
};

async function get() {
  return prisma.siteMedia.findUnique({ where: { id: 1 } });
}

/** Upsert with the singleton retry described in CLAUDE.md. */
async function save(data: SaveSiteMediaInput) {
  try {
    return await prisma.siteMedia.upsert({
      where: { id: 1 },
      update: data,
      create: { id: 1, ...data },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return prisma.siteMedia.update({ where: { id: 1 }, data });
  }
}

async function reset() {
  await prisma.siteMedia.deleteMany({ where: { id: 1 } });
}

export const siteMediaService = { get, save, reset };
