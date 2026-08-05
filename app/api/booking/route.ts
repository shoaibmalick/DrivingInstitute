import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  createBookingSchema,
  ServiceTooLongForSlotError,
  submitBooking,
  UnknownServiceError,
} from "@/features/booking";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";
import { StripeNotConfiguredError } from "@/lib/stripe";
import {
  BookingContentionError,
  BookingSlotFullError,
  BookingSlotNotFoundError,
} from "@/server/services/bookingService";

export async function POST(request: Request) {
  if (!isFeatureEnabled("booking")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`booking:${ip}`, { max: 5, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429 },
    );
  }

  const body = await request.json();
  const parsed = createBookingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid booking details.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await submitBooking(parsed.data);
    if ("checkoutUrl" in result) {
      return NextResponse.json({ checkoutUrl: result.checkoutUrl }, { status: 200 });
    }
    return NextResponse.json({ booking: result.booking }, { status: 201 });
  } catch (error) {
    if (error instanceof BookingSlotFullError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    // 503 with Retry-After rather than 500: the request was fine and will
    // probably succeed on a second attempt.
    if (error instanceof BookingContentionError) {
      return NextResponse.json(
        { error: "We couldn't confirm that just now — please try again." },
        { status: 503, headers: { "Retry-After": "2" } },
      );
    }
    if (error instanceof BookingSlotNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    if (error instanceof UnknownServiceError) {
      return NextResponse.json({ error: "That service isn't offered." }, { status: 400 });
    }
    // 409 rather than 400: the request was well formed, it conflicts with how
    // long that appointment actually takes.
    if (error instanceof ServiceTooLongForSlotError) {
      return NextResponse.json(
        { error: "That appointment needs longer than this slot — please pick another time." },
        { status: 409 },
      );
    }
    if (error instanceof StripeNotConfiguredError) {
      return NextResponse.json(
        { error: "Online payment is not available right now — please call us to book." },
        { status: 503 },
      );
    }
    throw error;
  }
}
