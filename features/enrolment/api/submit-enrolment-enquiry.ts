import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { getCourseCatalog } from "@/features/course-catalog";
import { sendEmail } from "@/lib/email";
import { escapeHtml } from "@/lib/html";
import { enrolmentEnquiryService } from "@/server/services/enrolmentEnquiryService";

import type { CreateEnrolmentEnquiryInput } from "../schema/enrolment-enquiry.schema";

/**
 * A date input submits "YYYY-MM-DD" with no zone. Read as UTC midnight so the
 * stored instant is the day that was picked, not the day before it somewhere
 * else — nobody is choosing a time of day here, they are choosing a date.
 *
 * Read it back with `formatDateOnly`, never the timezone-shifting formatters.
 */
function asDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

/**
 * Human labels for the notification, resolved rather than typed. The package
 * name comes from the dashboard-editable catalogue, so the email names the
 * package the student actually saw.
 */
async function describeInterest(input: CreateEnrolmentEnquiryInput): Promise<string> {
  if (input.packageTier) {
    const { tiers } = await getCourseCatalog();
    const tier = tiers.find((pack) => pack.tier === input.packageTier);
    return tier ? `${tier.name} package` : `${input.packageTier} package`;
  }
  if (input.serviceSlug) {
    const service = services.find((entry) => entry.slug === input.serviceSlug);
    return service ? service.name : input.serviceSlug;
  }
  // Unreachable: the schema refuses an enquiry naming neither. Here so a future
  // schema change cannot silently produce an empty subject line.
  return "General enquiry";
}

export async function submitEnrolmentEnquiry(input: CreateEnrolmentEnquiryInput) {
  const enquiry = await enrolmentEnquiryService.create({
    name: input.name,
    email: input.email,
    phone: input.phone,
    packageTier: input.packageTier,
    serviceSlug: input.serviceSlug,
    preferredStartDate: input.preferredStartDate ? asDate(input.preferredStartDate) : undefined,
    pickupLocation: input.pickupLocation,
    notes: input.notes,
  });

  const interest = await describeInterest(input);

  /**
   * Two emails, and both are wrapped.
   *
   * The row is already saved above. A mail failure must never lose it — the
   * acknowledgement failing is bad, the enquiry vanishing is worse.
   *
   * Every interpolated value is escaped. This is hand-built HTML sent from the
   * business's own domain: an unescaped name is a working link, and the staff
   * notification is read by people with every reason to trust it.
   */
  try {
    const outcome = await sendEmail({
      to: input.email,
      subject: `We've got your enquiry — ${siteConfig.business.name}`,
      html: `
        <p>Hi ${escapeHtml(input.name)},</p>
        <p>Thanks for getting in touch about ${escapeHtml(interest)}. One of our team will call you
        to talk it through, answer any questions, and arrange your lessons around your schedule.</p>
        <p><strong>Nothing is booked yet.</strong> We confirm everything on the phone first.</p>
        <p>If you'd rather reach us sooner, call ${escapeHtml(siteConfig.business.phone)}.</p>
        <p>${escapeHtml(siteConfig.business.name)}</p>
      `,
    });

    // `sendEmail` resolving is not proof it sent — with no transport configured
    // it resolves having done nothing at all. The outcome is what says.
    if (!outcome.delivered) {
      console.warn(`Enrolment acknowledgement not delivered for enquiry ${enquiry.id}`);
    }
  } catch (error) {
    // The enquiry id, never the address. Server logs are a lower-trust store
    // than the database and are read by more people; the id finds the row.
    console.error(`Enrolment acknowledgement failed to send for enquiry ${enquiry.id}`, error);
  }

  try {
    const outcome = await sendEmail({
      to: siteConfig.business.email,
      subject: `Enrolment enquiry — ${interest}`,
      html: `
        <p><strong>${escapeHtml(input.name)}</strong> has enquired about ${escapeHtml(interest)}.</p>
        <ul>
          <li>Phone: ${escapeHtml(input.phone)}</li>
          <li>Email: ${escapeHtml(input.email)}</li>
          <li>Start date: ${
            input.preferredStartDate
              ? escapeHtml(input.preferredStartDate)
              : "not specified — arrange on the call"
          }</li>
          ${input.pickupLocation ? `<li>Pickup: ${escapeHtml(input.pickupLocation)}</li>` : ""}
        </ul>
        ${input.notes ? `<p>${escapeHtml(input.notes)}</p>` : ""}
        <p>The full enquiry is in the dashboard under Enrolments.</p>
      `,
    });

    if (!outcome.delivered) {
      console.warn(`Enrolment notification not delivered for enquiry ${enquiry.id}`);
    }
  } catch (error) {
    console.error(`Enrolment notification failed to send for enquiry ${enquiry.id}`, error);
  }

  return enquiry;
}
