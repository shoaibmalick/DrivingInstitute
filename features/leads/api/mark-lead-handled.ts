"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { leadService } from "@/server/services/leadService";

export async function markLeadHandledAction(leadId: string) {
  await requireAdmin();

  await leadService.markHandled(leadId);
}
