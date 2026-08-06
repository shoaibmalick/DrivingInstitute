import { services } from "@/config/content/services";
import { BookingList, listAllBookings, type BookingRow } from "@/features/booking";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const { bookings, total } = await listAllBookings();

  // The service lookup and the time formatting both stay on the server:
  // config/content/services.ts and the business timezone have no business in
  // the browser bundle, and preformatting rules out a hydration mismatch.
  // Bookings keep the full date *and time* — an appointment's time is the
  // whole point, unlike a lead's arrival date.
  const rows: BookingRow[] = bookings.map((booking) => {
    const service = services.find((candidate) => candidate.slug === booking.serviceSlug);

    return {
      id: booking.id,
      customerName: booking.customerName,
      customerEmail: booking.customerEmail,
      customerPhone: booking.customerPhone,
      serviceName: service?.name ?? booking.serviceSlug,
      startsAtLabel: formatDateTime(booking.slot.startsAt),
      status: booking.status,
      paid: booking.paid,
      tracksPayment: Boolean(service?.depositAmount),
    };
  });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Bookings</h1>

      {total > rows.length && (
        // Capped so the page stays loadable as records accumulate; say what
        // is being withheld rather than truncating silently.
        <p className="text-muted-foreground text-sm">
          Showing the {rows.length} most recent of {total} bookings.
        </p>
      )}

      <BookingList bookings={rows} />
    </div>
  );
}
