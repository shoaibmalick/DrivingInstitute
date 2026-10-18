"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth-guards";
import { courseCatalogService } from "@/server/services/courseCatalogService";

import { saveCourseCatalogSchema, toCatalog } from "../schema/course-catalog.schema";

export type CourseCatalogActionResult =
  { ok: true; message: string } | { ok: false; error: string };

/**
 * Save the whole catalogue.
 *
 * Revalidates from the root layout down: prices appear on the homepage,
 * /packages, /courses and /book, and nothing narrower covers all of them.
 */
export async function saveCourseCatalogAction(input: unknown): Promise<CourseCatalogActionResult> {
  await requireAdmin();

  const parsed = saveCourseCatalogSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Some of those details aren't valid.",
    };
  }

  await courseCatalogService.save(toCatalog(parsed.data));
  revalidatePath("/", "layout");

  return { ok: true, message: "Saved. The website now shows these prices and details." };
}

/** Delete the saved catalogue, so the site shows the defaults in config again. */
export async function resetCourseCatalogAction(): Promise<CourseCatalogActionResult> {
  await requireAdmin();

  await courseCatalogService.reset();
  revalidatePath("/", "layout");

  return { ok: true, message: "Reset. The website is showing the default prices again." };
}
