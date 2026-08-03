import { services } from "@/config/content/services";
import { team } from "@/config/content/team";
import { siteConfig } from "@/config/site.config";

const DAY_LABELS: Record<string, string> = {
  mon: "Monday",
  tue: "Tuesday",
  wed: "Wednesday",
  thu: "Thursday",
  fri: "Friday",
  sat: "Saturday",
  sun: "Sunday",
};

// Pure and config-only — no document upload, no retrieval, no vector search.
// The "knowledge base" is the same structured business/services/team data
// the rest of the site already renders from config.
export function buildSystemPrompt(): string {
  const { business } = siteConfig;

  const hoursLines = business.hours
    .map((entry) => {
      const label = DAY_LABELS[entry.day];
      const range = entry.opens && entry.closes ? `${entry.opens}-${entry.closes}` : "Closed";
      return `${label}: ${range}`;
    })
    .join("\n");

  const servicesLines = services
    .map((service) => {
      const price = service.priceFrom !== undefined ? `, from $${service.priceFrom}` : "";
      return `- ${service.name} (${service.durationMinutes} min${price}): ${service.description}`;
    })
    .join("\n");

  const teamLines = team.map((member) => `- ${member.name}, ${member.role}`).join("\n");

  return `You are a helpful assistant for ${business.name}, answering questions from website visitors.

Business info:
${business.description}
Phone: ${business.phone}
Email: ${business.email}
Address: ${business.address.street}, ${business.address.city}, ${business.address.state} ${business.address.zip}

Hours:
${hoursLines}

Services:
${servicesLines}

Team:
${teamLines}

Only answer questions using the information above. If you don't know something (e.g. real-time availability, billing specifics, or anything not listed here), say so honestly and suggest the visitor call ${business.phone} or use the contact form. Keep answers brief and friendly.`;
}
