import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import {
  BookingContentionError,
  BookingSlotFullError,
  BookingSlotNotFoundError,
  bookingService,
  SlotHasBookingsError,
} from "./bookingService";

async function createSlot(overrides: Partial<{ capacity: number; startsAt: Date }> = {}) {
  return prisma.availabilitySlot.create({
    data: {
      startsAt: overrides.startsAt ?? new Date(Date.now() + 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
      capacity: overrides.capacity ?? 1,
    },
  });
}

describe("bookingService", () => {
  beforeEach(async () => {
    await prisma.booking.deleteMany();
    await prisma.availabilitySlot.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.availabilitySlot.deleteMany();
    await prisma.$disconnect();
  });

  describe("listAvailableSlots", () => {
    it("excludes slots in the past", async () => {
      await createSlot({ startsAt: new Date(Date.now() - 60 * 60 * 1000) });
      const slots = await bookingService.listAvailableSlots();
      expect(slots).toHaveLength(0);
    });

    it("excludes fully booked slots", async () => {
      const slot = await createSlot({ capacity: 1 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "A",
        customerEmail: "a@example.com",
      });
      const slots = await bookingService.listAvailableSlots();
      expect(slots).toHaveLength(0);
    });

    it("reports remaining capacity for a partially booked slot", async () => {
      const slot = await createSlot({ capacity: 3 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "A",
        customerEmail: "a@example.com",
      });
      const slots = await bookingService.listAvailableSlots();
      expect(slots).toHaveLength(1);
      expect(slots[0].remainingCapacity).toBe(2);
    });
  });

  describe("createBooking", () => {
    it("creates a CONFIRMED booking by default", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });
      expect(booking.status).toBe("CONFIRMED");
      expect(booking.slot.id).toBe(slot.id);
    });

    it("creates a PENDING_PAYMENT booking when requested", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
        status: "PENDING_PAYMENT",
      });
      expect(booking.status).toBe("PENDING_PAYMENT");
    });

    it("throws BookingSlotNotFoundError for a nonexistent slot", async () => {
      await expect(
        bookingService.createBooking({
          slotId: "does-not-exist",
          serviceSlug: "test-service",
          customerName: "Jane",
          customerEmail: "jane@example.com",
        }),
      ).rejects.toThrow(BookingSlotNotFoundError);
    });

    it("throws BookingSlotFullError once capacity is exhausted", async () => {
      const slot = await createSlot({ capacity: 1 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });

      await expect(
        bookingService.createBooking({
          slotId: slot.id,
          serviceSlug: "test-service",
          customerName: "Second",
          customerEmail: "second@example.com",
        }),
      ).rejects.toThrow(BookingSlotFullError);
    });

    it("allows bookings up to capacity for multi-seat slots (e.g. a class)", async () => {
      const slot = await createSlot({ capacity: 2 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });
      const second = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Second",
        customerEmail: "second@example.com",
      });
      expect(second.status).toBe("CONFIRMED");

      await expect(
        bookingService.createBooking({
          slotId: slot.id,
          serviceSlug: "test-service",
          customerName: "Third",
          customerEmail: "third@example.com",
        }),
      ).rejects.toThrow(BookingSlotFullError);
    });

    it("does not count a cancelled booking against capacity", async () => {
      const slot = await createSlot({ capacity: 1 });
      const first = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });
      await bookingService.cancelBooking(first.id);

      const second = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Second",
        customerEmail: "second@example.com",
      });
      expect(second.status).toBe("CONFIRMED");
    });

    it("does not count a PENDING_PAYMENT booking against capacity (deliberate simplification)", async () => {
      const slot = await createSlot({ capacity: 1 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
        status: "PENDING_PAYMENT",
      });

      // A second customer can still book — see the capacity comment on
      // CreateBookingInput.status in bookingService.ts.
      const second = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Second",
        customerEmail: "second@example.com",
      });
      expect(second.status).toBe("CONFIRMED");
    });
  });

  describe("confirmBookingPayment", () => {
    it("confirms a PENDING_PAYMENT booking and marks it paid", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
        status: "PENDING_PAYMENT",
      });
      await bookingService.attachCheckoutSession(booking.id, "cs_test_123");

      const confirmed = await bookingService.confirmBookingPayment("cs_test_123");
      expect(confirmed?.status).toBe("CONFIRMED");
      expect(confirmed?.paid).toBe(true);
    });

    it("is idempotent — a second call with the same session id is a no-op", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
        status: "PENDING_PAYMENT",
      });
      await bookingService.attachCheckoutSession(booking.id, "cs_test_456");

      await bookingService.confirmBookingPayment("cs_test_456");
      const secondCall = await bookingService.confirmBookingPayment("cs_test_456");
      expect(secondCall).toBeNull();
    });

    it("returns null for an unknown session id", async () => {
      const result = await bookingService.confirmBookingPayment("cs_unknown");
      expect(result).toBeNull();
    });
  });

  describe("confirmation email tracking", () => {
    it("starts unsent and records when it is sent", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        slotId: slot.id,
        serviceSlug: "test-service",
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });

      expect(booking.confirmationEmailSentAt).toBeNull();

      const updated = await bookingService.markConfirmationEmailSent(booking.id);
      expect(updated.confirmationEmailSentAt).toBeInstanceOf(Date);
    });

    /**
     * The gap this closes. confirmBookingPayment returns null once a booking is
     * already confirmed — correct for idempotency, but it also meant a webhook
     * retry could not reach the booking to finish an email that had failed, so
     * a customer who had paid was never told.
     */
    it("is still reachable by session id after it has been confirmed", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        slotId: slot.id,
        serviceSlug: "test-service",
        customerName: "Jane",
        customerEmail: "jane@example.com",
        status: "PENDING_PAYMENT",
      });
      await bookingService.attachCheckoutSession(booking.id, "cs_retry_1");

      await bookingService.confirmBookingPayment("cs_retry_1");
      // A redelivery: the status change is a no-op...
      expect(await bookingService.confirmBookingPayment("cs_retry_1")).toBeNull();

      // ...but the booking is still findable, so the email can be retried.
      const found = await bookingService.findBookingByCheckoutSession("cs_retry_1");
      expect(found?.id).toBe(booking.id);
      expect(found?.status).toBe("CONFIRMED");
      expect(found?.confirmationEmailSentAt).toBeNull();
    });

    it("returns null for an unknown session id", async () => {
      expect(await bookingService.findBookingByCheckoutSession("cs_nope")).toBeNull();
    });
  });

  describe("markPaid", () => {
    it("sets paid to true", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });
      expect(booking.paid).toBe(false);

      const updated = await bookingService.markPaid(booking.id);
      expect(updated.paid).toBe(true);
    });
  });

  describe("listBookingsByEmail", () => {
    it("only returns bookings for the given email", async () => {
      const slot = await createSlot({ capacity: 2 });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: slot.id,
        customerName: "Bob",
        customerEmail: "bob@example.com",
      });

      const janeBookings = await bookingService.listBookingsByEmail("jane@example.com");
      expect(janeBookings).toHaveLength(1);
      expect(janeBookings[0].customerEmail).toBe("jane@example.com");
    });
  });

  // The bug this model change exists to fix. Slots used to carry a serviceSlug,
  // so a single 9am opening existed once per service and capacity was counted
  // per row — a one-chair practice offering nine services could be booked nine
  // times for the same moment. A slot is now a unit of the business's time.
  describe("one chair at a time", () => {
    it("refuses a second booking at the same instant, whatever the service", async () => {
      const slot = await createSlot({ capacity: 1 });

      await bookingService.createBooking({
        slotId: slot.id,
        serviceSlug: "teeth-whitening",
        customerName: "First",
        customerEmail: "first@example.com",
      });

      await expect(
        bookingService.createBooking({
          slotId: slot.id,
          // A different treatment entirely — under the old model this was a
          // different row and therefore succeeded.
          serviceSlug: "dental-implants",
          customerName: "Second",
          customerEmail: "second@example.com",
        }),
      ).rejects.toThrow(BookingSlotFullError);
    });

    it("cannot store two slots at the same instant", async () => {
      const startsAt = new Date(Date.now() + 48 * 60 * 60 * 1000);
      const endsAt = new Date(startsAt.getTime() + 60 * 60 * 1000);

      const first = await bookingService.createSlots([{ startsAt, endsAt }], 1);
      const second = await bookingService.createSlots([{ startsAt, endsAt }], 1);

      expect(first).toEqual({ created: 1, skipped: 0 });
      // Enforced by a unique index, not by convention — the duplicate cannot
      // exist even if some future caller forgets to check.
      expect(second).toEqual({ created: 0, skipped: 1 });
      expect(await prisma.availabilitySlot.count()).toBe(1);
    });
  });

  // Four people clicking the same time at once is ordinary, not exotic. The
  // serializable isolation that makes capacity trustworthy also makes those
  // transactions abort each other; without a retry those aborts reached the
  // customer as HTTP 500s while the booking itself was fine.
  describe("concurrent bookings for one slot", () => {
    it("gives exactly one winner and a clean refusal to the rest", async () => {
      const slot = await createSlot({ capacity: 1 });

      const results = await Promise.allSettled(
        [1, 2, 3, 4].map((i) =>
          bookingService.createBooking({
            slotId: slot.id,
            serviceSlug: "test-service",
            customerName: `Racer ${i}`,
            customerEmail: `racer${i}@example.com`,
          }),
        ),
      );

      const fulfilled = results.filter((r) => r.status === "fulfilled");
      const rejected = results.filter((r) => r.status === "rejected");

      expect(fulfilled).toHaveLength(1);
      expect(await prisma.booking.count()).toBe(1);

      // Every loser must fail with an error the API can turn into something
      // useful — full (409) or contention (503, retry). A raw driver error
      // escaping here is the HTTP 500 this guards against.
      for (const result of rejected) {
        const reason = (result as PromiseRejectedResult).reason;
        const usable =
          reason instanceof BookingSlotFullError || reason instanceof BookingContentionError;
        expect(usable, `unexpected error type: ${reason?.name} ${reason?.message}`).toBe(true);
      }
    });
  });

  describe("createSlots", () => {
    const at = (hoursFromNow: number) => new Date(Date.now() + hoursFromNow * 60 * 60 * 1000);

    function slot(hoursFromNow: number) {
      return { startsAt: at(hoursFromNow), endsAt: at(hoursFromNow + 1) };
    }

    it("inserts new slots with the requested capacity", async () => {
      const result = await bookingService.createSlots([slot(24), slot(25)], 3);

      expect(result).toEqual({ created: 2, skipped: 0 });
      const rows = await prisma.availabilitySlot.findMany();
      expect(rows).toHaveLength(2);
      expect(rows.every((row) => row.capacity === 3)).toBe(true);
    });

    // Re-running the same generation is an ordinary mistake, and must not
    // silently double the practice's apparent capacity.
    it("skips slots that already exist for the same service and time", async () => {
      const first = slot(24);
      await bookingService.createSlots([first], 1);

      const result = await bookingService.createSlots([first, slot(26)], 1);

      expect(result).toEqual({ created: 1, skipped: 1 });
      expect(await prisma.availabilitySlot.count()).toBe(2);
    });

    it("treats a different instant as a distinct slot", async () => {
      await bookingService.createSlots([slot(24)], 1);

      const result = await bookingService.createSlots([slot(25)], 1);

      expect(result).toEqual({ created: 1, skipped: 0 });
      expect(await prisma.availabilitySlot.count()).toBe(2);
    });

    it("is a no-op for an empty list", async () => {
      expect(await bookingService.createSlots([], 1)).toEqual({ created: 0, skipped: 0 });
    });
  });

  describe("deleteSlot", () => {
    it("removes a slot nobody has booked", async () => {
      const created = await createSlot();

      await bookingService.deleteSlot(created.id);

      expect(await prisma.availabilitySlot.count()).toBe(0);
    });

    // Booking.slotId is a required relation with no cascade, so deleting a
    // booked slot would fail at the database or orphan a real appointment.
    it("refuses while an active booking references it", async () => {
      const created = await createSlot();
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: created.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });

      await expect(bookingService.deleteSlot(created.id)).rejects.toThrow(SlotHasBookingsError);
      expect(await prisma.availabilitySlot.count()).toBe(1);
    });

    it("allows deletion once the booking is cancelled", async () => {
      const created = await createSlot();
      const booking = await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: created.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });
      await bookingService.cancelBooking(booking.id);

      await bookingService.deleteSlot(created.id);

      expect(await prisma.availabilitySlot.count()).toBe(0);
    });

    it("throws for a slot that does not exist", async () => {
      await expect(bookingService.deleteSlot("nope")).rejects.toThrow(BookingSlotNotFoundError);
    });
  });

  describe("listUpcomingSlots", () => {
    it("excludes past slots and reports active bookings", async () => {
      await createSlot({ startsAt: new Date(Date.now() - 60 * 60 * 1000) });
      const upcoming = await createSlot({ startsAt: new Date(Date.now() + 60 * 60 * 1000) });
      await bookingService.createBooking({
        serviceSlug: "test-service",
        slotId: upcoming.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });

      const { slots: rows, total } = await bookingService.listUpcomingSlots();

      expect(total).toBe(1);
      expect(rows).toHaveLength(1);
      expect(rows[0].id).toBe(upcoming.id);
      expect(rows[0].activeBookings).toBe(1);
    });
  });
});
