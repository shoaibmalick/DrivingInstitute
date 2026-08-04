"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { bookingService } from "@/server/services/bookingService";

export async function cancelBookingAction(bookingId: string) {
  await requireAdmin();

  await bookingService.cancelBooking(bookingId);
}
