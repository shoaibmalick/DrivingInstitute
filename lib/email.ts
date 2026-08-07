import { Resend } from "resend";
import { sanitiseSubject } from "@/lib/html";

const resend = process.env.RESEND_API_KEY ? new Resend(process.env.RESEND_API_KEY) : null;

type SendEmailInput = {
  to: string;
  subject: string;
  html: string;
};

/**
 * `jane.doe@example.com` -> `j***@example.com`.
 *
 * This line only fires when email is unconfigured, which in production means
 * sends are being dropped — worth a log. But server logs are a lower-trust
 * store than the database, and a patient's address in one is a disclosure with
 * no upside. The domain survives because that is the part worth debugging.
 */
function redactEmail(address: string): string {
  const at = address.indexOf("@");
  if (at < 1) return "***";
  return `${address[0]}***${address.slice(at)}`;
}

export async function sendEmail({ to, subject, html }: SendEmailInput): Promise<void> {
  // Centralised rather than applied per template: subjects are built from user
  // input in several places, and a choke point cannot be forgotten by the next
  // template someone adds. `html` deliberately is NOT escaped here — it is
  // assembled markup by the time it arrives, so escaping it would show every
  // patient raw tags. Escaping belongs at each interpolation site; see
  // lib/html.ts.
  const safeSubject = sanitiseSubject(subject);

  if (!resend) {
    console.warn(
      `[email] RESEND_API_KEY not set — skipping send to ${redactEmail(to)}: "${safeSubject}"`,
    );
    return;
  }

  const from = process.env.RESEND_FROM_EMAIL;
  if (!from) {
    throw new Error("RESEND_FROM_EMAIL is not set");
  }

  await resend.emails.send({ from, to, subject: safeSubject, html });
}
