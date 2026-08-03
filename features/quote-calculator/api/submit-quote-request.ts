import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { leadService } from "@/server/services/leadService";
import type { QuoteRequestInput } from "../schema/quote.schema";
import { calculateEstimate } from "./calculate-estimate";

export async function submitQuoteRequest(input: QuoteRequestInput) {
  const estimate = calculateEstimate(input.serviceSlug, input.selections);
  if (!estimate) {
    throw new Error("Unknown service.");
  }

  const breakdown = [
    `Base price: $${estimate.basePrice}`,
    ...estimate.lineItems.map((item) => `${item.label}: $${item.amount}`),
    `Estimated total: $${estimate.total}`,
  ].join("\n");

  const lead = await leadService.createLead({
    name: input.name,
    email: input.email,
    phone: input.phone,
    message: `Quote request for ${estimate.serviceName}:\n${breakdown}`,
  });

  await sendEmail({
    to: siteConfig.business.email,
    subject: `New quote request from ${input.name} — ${estimate.serviceName}`,
    html: `<p>${breakdown.replace(/\n/g, "<br />")}</p><p>Contact: ${input.email}${input.phone ? `, ${input.phone}` : ""}</p>`,
  });

  return { lead, estimate };
}
