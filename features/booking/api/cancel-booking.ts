"use server";

import { auth } from "@/auth";
import { bookingService } from "@/server/services/bookingService";

export async function cancelBookingAction(bookingId: string) {
  const session = await auth();
  if (!session) {
    throw new Error("Unauthorized");
  }

  await bookingService.cancelBooking(bookingId);
}
