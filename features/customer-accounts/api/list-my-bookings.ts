import { bookingService } from "@/server/services/bookingService";

export async function listMyBookings(email: string) {
  return bookingService.listBookingsByEmail(email);
}
