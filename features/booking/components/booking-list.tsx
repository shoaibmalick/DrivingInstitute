"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { cancelBookingAction, type BookingActionResult } from "../api/cancel-booking";
import { markBookingPaidAction } from "../api/mark-paid";

/**
 * Narrow view-model — see ReviewModerationList for why the label is formatted
 * on the server. `serviceName` and `tracksPayment` are resolved there too,
 * from config/content/services.ts, which has no business in the browser
 * bundle.
 */
export type BookingRow = {
  id: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  serviceName: string;
  startsAtLabel: string;
  status: "PENDING_PAYMENT" | "CONFIRMED" | "CANCELLED";
  paid: boolean;
  tracksPayment: boolean;
};

export function BookingList({ bookings }: { bookings: BookingRow[] }) {
  // Empty state and status line stay together in here, for the same reason as
  // the other two lists: an action that empties the view must not take its own
  // confirmation message down with it.
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<BookingActionResult | null>(null);
  const [acting, setActing] = useState<{ id: string; verb: string } | null>(null);
  const [confirmingCancelId, setConfirmingCancelId] = useState<string | null>(null);

  function run(id: string, verb: string, action: () => Promise<BookingActionResult>) {
    setResult(null);
    setActing({ id, verb });

    startTransition(async () => {
      setResult(await action());
      router.refresh();
      // Cleared together — a confirm left armed after the list reorders would
      // point at a different booking.
      setActing(null);
      setConfirmingCancelId(null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="sr-only">
        {result ? (result.ok ? result.message : result.error) : ""}
      </p>
      {result && (
        // aria-hidden because the live region above already announces this
        // text; without it a screen reader reads the same message twice.
        <p
          aria-hidden="true"
          className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
        >
          {result.ok ? result.message : result.error}
        </p>
      )}

      {bookings.length === 0 && <p className="text-muted-foreground text-sm">No bookings yet.</p>}

      {bookings.map((booking) => {
        const busy = acting?.id === booking.id;

        return (
          <div
            key={booking.id}
            className="border-border flex flex-col gap-3 rounded-lg border p-4 text-sm sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex min-w-0 flex-col gap-1">
              <p className="text-foreground font-medium">
                {booking.customerName} — {booking.serviceName}
              </p>
              <p className="text-muted-foreground">
                {booking.startsAtLabel} · {booking.customerEmail}
                {booking.customerPhone ? ` · ${booking.customerPhone}` : ""}
              </p>
              <p className="text-muted-foreground">
                Status: {booking.status}
                {booking.tracksPayment ? ` · ${booking.paid ? "Paid" : "Not paid yet"}` : ""}
              </p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {confirmingCancelId === booking.id ? (
                <>
                  {/* Confirm sits to the right of where Cancel was, so a
                      double-click cannot carry through to it. */}
                  <span className="text-muted-foreground">Cancel this booking?</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => setConfirmingCancelId(null)}
                  >
                    Keep it
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      run(booking.id, "Cancelling…", () =>
                        cancelBookingAction({ bookingId: booking.id }),
                      )
                    }
                  >
                    {busy && acting?.verb === "Cancelling…" ? "Cancelling…" : "Yes, cancel"}
                  </Button>
                </>
              ) : (
                <>
                  {booking.tracksPayment && !booking.paid && booking.status !== "CANCELLED" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled={pending}
                      onClick={() =>
                        run(booking.id, "Marking…", () =>
                          markBookingPaidAction({ bookingId: booking.id }),
                        )
                      }
                    >
                      {busy && acting?.verb === "Marking…" ? "Marking…" : "Mark paid"}
                    </Button>
                  )}
                  {booking.status === "CONFIRMED" && (
                    // Confirmed behind a step: cancelling frees the slot and
                    // the customer is expecting to be seen.
                    <Button
                      variant="destructive"
                      size="sm"
                      disabled={pending}
                      onClick={() => setConfirmingCancelId(booking.id)}
                    >
                      Cancel
                    </Button>
                  )}
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
