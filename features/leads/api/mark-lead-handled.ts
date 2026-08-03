"use server";

import { auth } from "@/auth";
import { leadService } from "@/server/services/leadService";

export async function markLeadHandledAction(leadId: string) {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await leadService.markHandled(leadId);
}
