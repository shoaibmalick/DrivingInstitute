import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { stripeCurrency } from "@/lib/money";
import { sendEmail } from "@/lib/email";
import { siteUrl } from "@/lib/env";
import { isFeatureEnabled } from "@/lib/features";
import { formatDateTimeLong } from "@/lib/format";
import { escapeHtml } from "@/lib/html";
import { requireStripe } from "@/lib/stripe";
import { bookingService, BookingSlotNotFoundError } from "@/server/services/bookingService";
import { settingsService } from "@/server/services/settingsService";
import type { CreateBookingInput } from "../schema/booking.schema";

export class UnknownServiceError extends Error {
  constructor(serviceSlug: string) {
    super(`No service configured with slug ${serviceSlug}.`);
    this.name = "UnknownServiceError";
  }
}

export class ServiceTooLongForSlotError extends Error {
  constructor(serviceSlug: string, slotId: string) {
    super(`Service ${serviceSlug} does not fit inside slot ${slotId}.`);
    this.name = "ServiceTooLongForSlotError";
  }
}

type SubmitBookingResult =
  { checkoutUrl: string } | { booking: Awaited<ReturnType<typeof bookingService.createBooking>> };

export async function submitBooking(input: CreateBookingInput): Promise<SubmitBookingResult> {
  const slot = await bookingService.getSlotById(input.slotId);
  if (!slot) {
    throw new BookingSlotNotFoundError(input.slotId);
  }

  // The service is the customer's choice now, so it is untrusted input and is
  // checked here rather than read off the slot.
  const service = services.find((candidate) => candidate.slug === input.serviceSlug);
  if (!service) {
    throw new UnknownServiceError(input.serviceSlug);
  }

  // With one chair, a 60-minute treatment booked into a 30-minute slot puts the
  // business into the next appointment. The UI only offers services that fit,
  // but that is a convenience — this is the boundary that enforces it.
  const slotMinutes = Math.round((slot.endsAt.getTime() - slot.startsAt.getTime()) / 60_000);
  if (service.durationMinutes > slotMinutes) {
    throw new ServiceTooLongForSlotError(input.serviceSlug, input.slotId);
  }
  const paymentSettings = await settingsService.getPaymentSettings();

  // Payments must be on, the service must have a deposit configured, AND the
  // business must currently collect payment upfront (not after the visit,
  // per PaymentSettings — see /dashboard/settings) for Stripe Checkout to be
  // required at booking time.
  const requiresUpfrontDeposit =
    isFeatureEnabled("payments") &&
    Boolean(service.depositAmount) &&
    paymentSettings.timing === "UPFRONT";

  if (requiresUpfrontDeposit) {
    // Resolved before the booking row is written, so an unconfigured till
    // fails the request outright rather than leaving a PENDING_PAYMENT
    // booking holding a slot that no checkout will ever arrive for.
    const stripe = await requireStripe();

    const booking = await bookingService.createBooking({ ...input, status: "PENDING_PAYMENT" });
    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            // Server-side config, never the request — see lib/money.ts and the
            // note on siteConfig.business.currency. The old literal "usd"
            // charged US dollars from every deployment, Ontario included.
            currency: stripeCurrency(),
            product_data: { name: `${service.name} deposit — ${siteConfig.business.name}` },
            unit_amount: service.depositAmount!,
          },
          quantity: 1,
        },
      ],
      customer_email: input.customerEmail,
      success_url: `${siteUrl}/booking/success`,
      cancel_url: `${siteUrl}/booking/cancelled`,
      metadata: { bookingId: booking.id },
    });

    if (!checkoutSession.url) {
      throw new Error("Stripe did not return a Checkout URL.");
    }

    await bookingService.attachCheckoutSession(booking.id, checkoutSession.id);

    return { checkoutUrl: checkoutSession.url };
  }

  const booking = await bookingService.createBooking(input);

  // The booking is the commitment; the email is a courtesy on top of it.
  //
  // Letting a send failure propagate meant the customer saw "something went
  // wrong" for a booking that had in fact been made — so they book again, or
  // ring to ask, and the practice ends up with a duplicate and a confused
  // patient. Resend being down, or RESEND_FROM_EMAIL unset while the API key is
  // present, is enough to trigger it.
  //
  // Unlike the Stripe webhook there is no retry mechanism here, so this is
  // best-effort by necessity: record it when it works, log loudly when it does
  // not, and never fail the booking over it.
  try {
    await sendEmail({
      to: input.customerEmail,
      subject: `Your booking with ${siteConfig.business.name} is confirmed`,
      // customerName is free text from a public form, and this email goes out
      // from the business's own domain — so unescaped it is a phishing
      // primitive aimed at whoever reads it, not a theoretical XSS. See
      // lib/html.ts.
      html: `
        <p>Hi ${escapeHtml(input.customerName)},</p>
        <p>Your appointment is confirmed for ${formatDateTimeLong(booking.slot.startsAt)}.</p>
        <p>${escapeHtml(siteConfig.business.name)}<br />${escapeHtml(siteConfig.business.phone)}</p>
      `,
    });
    await bookingService.markConfirmationEmailSent(booking.id);
  } catch (error) {
    // The booking id, not the address. Server logs are a lower-trust store
    // than the database and are read by more people; the id is enough to find
    // the row, and the row has the address.
    console.error(
      `[booking] confirmation email failed for booking ${booking.id} — the booking is confirmed and the customer has not been told`,
      error,
    );
  }

  return { booking };
}
