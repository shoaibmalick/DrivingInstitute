"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { bookingService } from "@/server/services/bookingService";

export async function markBookingPaidAction(bookingId: string) {
  await requireAdmin();

  await bookingService.markPaid(bookingId);
}
