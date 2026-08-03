import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { leadService } from "@/server/services/leadService";
import type { CreateLeadInput } from "../schema/lead.schema";

export async function submitLead(input: CreateLeadInput) {
  const lead = await leadService.createLead(input);

  await sendEmail({
    to: siteConfig.business.email,
    subject: `New website inquiry from ${input.name}`,
    html: `
      <p>New inquiry from ${input.name} (${input.email}${input.phone ? `, ${input.phone}` : ""}):</p>
      <p>${input.message}</p>
    `,
  });

  return lead;
}
