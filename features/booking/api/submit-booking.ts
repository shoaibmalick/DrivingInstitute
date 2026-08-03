import { siteConfig } from "@/config/site.config";
import { sendEmail } from "@/lib/email";
import { bookingService } from "@/server/services/bookingService";
import type { CreateBookingInput } from "../schema/booking.schema";

export async function submitBooking(input: CreateBookingInput) {
  const booking = await bookingService.createBooking(input);

  await sendEmail({
    to: input.customerEmail,
    subject: `Your booking with ${siteConfig.business.name} is confirmed`,
    html: `
      <p>Hi ${input.customerName},</p>
      <p>Your appointment is confirmed for ${booking.slot.startsAt.toLocaleString()}.</p>
      <p>${siteConfig.business.name}<br />${siteConfig.business.phone}</p>
    `,
  });

  return booking;
}
