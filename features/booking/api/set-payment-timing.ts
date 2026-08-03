"use server";

import { auth } from "@/auth";
import { settingsService } from "@/server/services/settingsService";

export async function setPaymentTimingAction(timing: "UPFRONT" | "AFTER_SERVICE") {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await settingsService.setPaymentTiming(timing);
}
