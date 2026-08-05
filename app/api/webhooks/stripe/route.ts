import { NextResponse } from "next/server";
import type Stripe from "stripe";
import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { formatDateTimeLong } from "@/lib/format";
import { stripe } from "@/lib/stripe";
import { bookingService } from "@/server/services/bookingService";

export async function POST(request: Request) {
  if (!stripe) {
    return NextResponse.json({ error: "Stripe is not configured." }, { status: 503 });
  }

  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    return NextResponse.json(
      { error: "Stripe webhook secret is not configured." },
      { status: 503 },
    );
  }

  const signature = request.headers.get("stripe-signature");
  if (!signature) {
    return NextResponse.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  const rawBody = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, signature, webhookSecret);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid signature";
    return NextResponse.json(
      { error: `Webhook signature verification failed: ${message}` },
      { status: 400 },
    );
  }

  if (event.type === "checkout.session.completed") {
    // Safe: Stripe's types don't narrow `event.data.object` from `event.type`,
    // but this branch only runs for "checkout.session.completed" events.
    const session = event.data.object as Stripe.Checkout.Session;

    // Idempotent: returns null when the booking is already CONFIRMED, which is
    // what makes a redelivered event safe.
    const confirmed = await bookingService.confirmBookingPayment(session.id);

    // ...but a redelivery is also how a failed email gets a second chance, so
    // fall back to a plain lookup. Previously this branch simply did nothing on
    // a retry, which meant an email that failed once was never sent at all and
    // the customer was never told about the appointment they had paid for.
    const booking = confirmed ?? (await bookingService.findBookingByCheckoutSession(session.id));

    if (booking && !booking.confirmationEmailSentAt) {
      // Deliberately not caught. Letting this throw returns a non-2xx, which is
      // precisely how Stripe is told to try again — and a failed webhook is
      // visible in their dashboard, where swallowing it would be silent.
      await sendEmail({
        to: booking.customerEmail,
        subject: `Your booking with ${siteConfig.business.name} is confirmed`,
        html: `
          <p>Hi ${booking.customerName},</p>
          <p>Your deposit was received and your appointment is confirmed for ${formatDateTimeLong(booking.slot.startsAt)}.</p>
          <p>${siteConfig.business.name}<br />${siteConfig.business.phone}</p>
        `,
      });

      // Only after a successful send, so a crash between the two re-sends
      // rather than silently dropping it. A duplicate confirmation is a far
      // smaller problem than none.
      await bookingService.markConfirmationEmailSent(booking.id);
    }
  }

  return NextResponse.json({ received: true });
}
