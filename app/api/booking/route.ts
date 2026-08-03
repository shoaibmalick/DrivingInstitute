import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createBookingSchema, submitBooking } from "@/features/booking";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";
import { BookingSlotFullError, BookingSlotNotFoundError } from "@/server/services/bookingService";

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
    const booking = await submitBooking(parsed.data);
    return NextResponse.json({ booking }, { status: 201 });
  } catch (error) {
    if (error instanceof BookingSlotFullError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    if (error instanceof BookingSlotNotFoundError) {
      return NextResponse.json({ error: error.message }, { status: 404 });
    }
    throw error;
  }
}
