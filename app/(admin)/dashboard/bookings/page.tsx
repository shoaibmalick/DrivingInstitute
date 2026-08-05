import { services } from "@/config/content/services";
import { cancelBookingAction, listAllBookings, markBookingPaidAction } from "@/features/booking";
import { formatDateTime } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const { bookings, total } = await listAllBookings();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Bookings</h1>
      {total > bookings.length && (
        // Capped so the page stays loadable as records accumulate; say what
        // is being withheld rather than truncating silently.
        <p className="text-muted-foreground text-sm">
          Showing the {bookings.length} most recent of {total} bookings.
        </p>
      )}
      <div className="flex flex-col gap-3">
        {bookings.length === 0 && <p className="text-muted-foreground text-sm">No bookings yet.</p>}
        {bookings.map((booking) => {
          const service = services.find((candidate) => candidate.slug === booking.serviceSlug);
          const tracksPayment = Boolean(service?.depositAmount);

          return (
            <div
              key={booking.id}
              className="border-border flex items-center justify-between rounded-lg border p-4 text-sm"
            >
              <div>
                <p className="text-foreground font-medium">
                  {booking.customerName} — {service?.name ?? booking.serviceSlug}
                </p>
                <p className="text-muted-foreground">
                  {formatDateTime(booking.slot.startsAt)} · {booking.customerEmail}
                  {booking.customerPhone ? ` · ${booking.customerPhone}` : ""}
                </p>
                <p className="text-muted-foreground">
                  Status: {booking.status}
                  {tracksPayment ? ` · ${booking.paid ? "Paid" : "Not paid yet"}` : ""}
                </p>
              </div>
              <div className="flex gap-3">
                {tracksPayment && !booking.paid && booking.status !== "CANCELLED" && (
                  <form
                    action={async () => {
                      "use server";
                      await markBookingPaidAction(booking.id);
                    }}
                  >
                    <button type="submit" className="text-foreground text-sm underline">
                      Mark paid
                    </button>
                  </form>
                )}
                {booking.status === "CONFIRMED" && (
                  <form
                    action={async () => {
                      "use server";
                      await cancelBookingAction(booking.id);
                    }}
                  >
                    <button type="submit" className="text-destructive text-sm underline">
                      Cancel
                    </button>
                  </form>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
