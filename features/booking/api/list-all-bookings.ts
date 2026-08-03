import { bookingService } from "@/server/services/bookingService";

export async function listAllBookings() {
  return bookingService.listAllBookings();
}
