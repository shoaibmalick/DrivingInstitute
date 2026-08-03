import { cancelBookingAction, listAllBookings } from "@/features/booking";

export const dynamic = "force-dynamic";

export default async function BookingsPage() {
  const bookings = await listAllBookings();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Bookings</h1>
      <div className="flex flex-col gap-3">
        {bookings.length === 0 && <p className="text-muted-foreground text-sm">No bookings yet.</p>}
        {bookings.map((booking) => (
          <div
            key={booking.id}
            className="border-border flex items-center justify-between rounded-lg border p-4 text-sm"
          >
            <div>
              <p className="text-foreground font-medium">
                {booking.customerName} — {booking.slot.serviceSlug}
              </p>
              <p className="text-muted-foreground">
                {booking.slot.startsAt.toLocaleString()} · {booking.customerEmail}
                {booking.customerPhone ? ` · ${booking.customerPhone}` : ""}
              </p>
              <p className="text-muted-foreground">Status: {booking.status}</p>
            </div>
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
        ))}
      </div>
    </div>
  );
}
