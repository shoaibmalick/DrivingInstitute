import { lessonClasses } from "@/config/content/lesson-packages";
import { packageTiers } from "@/config/content/packages";
import { courseCatalogService } from "@/server/services/courseCatalogService";

import { type CourseCatalog, courseCatalogSchema } from "../schema/course-catalog.schema";

/** The catalogue in config/content, which the site shows until the first save. */
export const DEFAULT_CATALOG: CourseCatalog = { tiers: packageTiers, lessonClasses };

export type CourseCatalogState = {
  catalog: CourseCatalog;
  /** True when Northline's saved catalogue is what the site is showing. */
  customised: boolean;
};

/**
 * The live course catalogue, with staff edits applied.
 *
 * Every page that shows a price reads this, never config directly, or a price
 * changed in the dashboard would update one page and not the next.
 *
 * Same shape of fallback as `getBusiness`, for the same reasons. No stored row
 * means config. A row that no longer parses (written by an older schema, or
 * edited by hand) falls back to config rather than reaching a page as an
 * unexpected shape, and so does an unreachable database: a learner should
 * still see prices. No `connection()` either, because Server Actions read this
 * too, and the root layout already makes every page per-request.
 */
export async function getCourseCatalogState(): Promise<CourseCatalogState> {
  try {
    const row = await courseCatalogService.get();
    if (!row) return { catalog: DEFAULT_CATALOG, customised: false };

    const parsed = courseCatalogSchema.safeParse(row.data);
    if (!parsed.success) {
      console.error("[course-catalog] stored catalogue is malformed; using config");
      return { catalog: DEFAULT_CATALOG, customised: false };
    }
    return { catalog: parsed.data, customised: true };
  } catch (error) {
    console.error("[course-catalog] could not read the catalogue; using config", error);
    return { catalog: DEFAULT_CATALOG, customised: false };
  }
}

export async function getCourseCatalog(): Promise<CourseCatalog> {
  return (await getCourseCatalogState()).catalog;
}
