import { getBusiness } from "@/features/site-settings";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/html";
import { leadService } from "@/server/services/leadService";
import type { CreateLeadInput } from "../schema/lead.schema";

export async function submitLead(input: CreateLeadInput) {
  const lead = await leadService.createLead(input);

  // Every value below is typed by an anonymous member of the public, and
  // `message` is unconstrained free text. Unescaped, it lands as live markup
  // in an email from the practice's own domain — see lib/html.ts.
  await sendEmail({
    to: (await getBusiness()).email,
    subject: `New website inquiry from ${input.name}`,
    html: `
      <p>New inquiry from ${escapeHtml(input.name)} (${escapeHtml(input.email)}${
        input.phone ? `, ${escapeHtml(input.phone)}` : ""
      }):</p>
      <p>${escapeHtml(input.message)}</p>
    `,
  });

  return lead;
}
