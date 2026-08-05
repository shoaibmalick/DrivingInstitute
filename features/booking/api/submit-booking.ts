import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { isFeatureEnabled } from "@/lib/features";
import { formatDateTime } from "@/lib/format";
import { stripe, StripeNotConfiguredError } from "@/lib/stripe";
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
    if (!stripe) {
      throw new StripeNotConfiguredError();
    }

    const booking = await bookingService.createBooking({ ...input, status: "PENDING_PAYMENT" });
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

    const checkoutSession = await stripe.checkout.sessions.create({
      mode: "payment",
      line_items: [
        {
          price_data: {
            currency: "usd",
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

  await sendEmail({
    to: input.customerEmail,
    subject: `Your booking with ${siteConfig.business.name} is confirmed`,
    html: `
      <p>Hi ${input.customerName},</p>
      <p>Your appointment is confirmed for ${formatDateTime(booking.slot.startsAt)}.</p>
      <p>${siteConfig.business.name}<br />${siteConfig.business.phone}</p>
    `,
  });

  return { booking };
}
