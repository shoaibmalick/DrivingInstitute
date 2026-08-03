import { leadService } from "@/server/services/leadService";

export async function listAllLeads() {
  return leadService.listAllLeads();
}
