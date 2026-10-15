"use server";

import { revalidatePath } from "next/cache";

import { requireAdmin } from "@/lib/auth-guards";
import { siteSettingsService } from "@/server/services/siteSettingsService";

import { saveOpeningHoursSchema } from "../schema/business.schema";
import type { SiteSettingsActionResult } from "./set-theme-preset";

/**
 * Save the business's opening week.
 *
 * Its own action rather than part of saveBusinessAction, so the hours card can
 * be saved without touching the phone or address, and the other way round.
 * Revalidates from the root layout: the hours reach the hero's hours strip,
 * the chatbot, any contact page, and the JSON-LD in the layout itself.
 */
export async function saveOpeningHoursAction(input: unknown): Promise<SiteSettingsActionResult> {
  await requireAdmin();

  const parsed = saveOpeningHoursSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Some of those hours aren't valid.",
    };
  }

  await siteSettingsService.saveOpeningHours(parsed.data.hours);
  revalidatePath("/", "layout");

  return { ok: true, message: "Days and hours saved. The website now shows them." };
}

/** Back to the hours in config/site.config.ts. */
export async function resetOpeningHoursAction(): Promise<SiteSettingsActionResult> {
  await requireAdmin();

  await siteSettingsService.saveOpeningHours(null);
  revalidatePath("/", "layout");

  return { ok: true, message: "Restored. The website is showing the original hours again." };
}
