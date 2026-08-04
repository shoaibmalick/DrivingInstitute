"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { settingsService } from "@/server/services/settingsService";

export async function setPaymentTimingAction(timing: "UPFRONT" | "AFTER_SERVICE") {
  await requireAdmin();

  await settingsService.setPaymentTiming(timing);
}
