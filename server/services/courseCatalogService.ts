import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Northline's stored course catalogue: tiers, hourly lessons and prices.
 *
 * Storage only. The shape is validated by the course-catalog feature on the way
 * in and again on the way out (see features/course-catalog), so this service
 * deals in plain JSON and never decides what a valid catalogue is.
 *
 * **An absent row is meaningful**: it means "render config". So `get` is a plain
 * read, not the upsert-on-read every other singleton here uses, and `reset`
 * deletes the row rather than writing a copy of config into it — a copy would
 * silently stop following config the next time config changed.
 */

/** Same structural check as siteSettingsService, for the same reason. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

async function get() {
  return prisma.courseCatalog.findUnique({ where: { id: 1 } });
}

/**
 * Replace the whole catalogue.
 *
 * Upsert with a retry, per the singleton note in CLAUDE.md: Prisma's upsert can
 * degrade to find-then-create, and two first saves landing together would both
 * find nothing and both insert. The loser's value still has to be written, so
 * it retries as an update rather than giving up.
 */
async function save(data: Prisma.InputJsonValue) {
  try {
    return await prisma.courseCatalog.upsert({
      where: { id: 1 },
      update: { data },
      create: { id: 1, data },
    });
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    return prisma.courseCatalog.update({ where: { id: 1 }, data: { data } });
  }
}

/** Back to config. deleteMany so a reset with nothing stored is a no-op. */
async function reset() {
  await prisma.courseCatalog.deleteMany({ where: { id: 1 } });
}

export const courseCatalogService = { get, save, reset };
