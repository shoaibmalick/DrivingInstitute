"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth-guards";
import { BookingNotFoundError, bookingService } from "@/server/services/bookingService";

export type BookingActionResult = { ok: true; message: string } | { ok: false; error: string };

const bookingIdSchema = z.object({ bookingId: z.string().min(1) });

/**
 * Returns a result rather than void — see the note in
 * features/reviews/api/moderate-review.ts. Cancelling is the most consequential
 * button on the bookings page and gave no sign it had worked.
 */
export async function cancelBookingAction(input: unknown): Promise<BookingActionResult> {
  await requireAdmin();

  const parsed = bookingIdSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "That booking reference isn't valid." };
  }

  try {
    await bookingService.cancelBooking(parsed.data.bookingId);
  } catch (error) {
    if (error instanceof BookingNotFoundError) {
      return { ok: false, error: "That booking no longer exists — this list is out of date." };
    }
    throw error;
  }

  return { ok: true, message: "Booking cancelled. The slot is available again." };
}
