import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { prisma } from "@/lib/prisma";
import { BookingSlotFullError, BookingSlotNotFoundError, bookingService } from "./bookingService";

async function createSlot(overrides: Partial<{ capacity: number; startsAt: Date }> = {}) {
  return prisma.availabilitySlot.create({
    data: {
      serviceSlug: "test-service",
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
          customerName: "Jane",
          customerEmail: "jane@example.com",
        }),
      ).rejects.toThrow(BookingSlotNotFoundError);
    });

    it("throws BookingSlotFullError once capacity is exhausted", async () => {
      const slot = await createSlot({ capacity: 1 });
      await bookingService.createBooking({
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });

      await expect(
        bookingService.createBooking({
          slotId: slot.id,
          customerName: "Second",
          customerEmail: "second@example.com",
        }),
      ).rejects.toThrow(BookingSlotFullError);
    });

    it("allows bookings up to capacity for multi-seat slots (e.g. a class)", async () => {
      const slot = await createSlot({ capacity: 2 });
      await bookingService.createBooking({
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });
      const second = await bookingService.createBooking({
        slotId: slot.id,
        customerName: "Second",
        customerEmail: "second@example.com",
      });
      expect(second.status).toBe("CONFIRMED");

      await expect(
        bookingService.createBooking({
          slotId: slot.id,
          customerName: "Third",
          customerEmail: "third@example.com",
        }),
      ).rejects.toThrow(BookingSlotFullError);
    });

    it("does not count a cancelled booking against capacity", async () => {
      const slot = await createSlot({ capacity: 1 });
      const first = await bookingService.createBooking({
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
      });
      await bookingService.cancelBooking(first.id);

      const second = await bookingService.createBooking({
        slotId: slot.id,
        customerName: "Second",
        customerEmail: "second@example.com",
      });
      expect(second.status).toBe("CONFIRMED");
    });

    it("does not count a PENDING_PAYMENT booking against capacity (deliberate simplification)", async () => {
      const slot = await createSlot({ capacity: 1 });
      await bookingService.createBooking({
        slotId: slot.id,
        customerName: "First",
        customerEmail: "first@example.com",
        status: "PENDING_PAYMENT",
      });

      // A second customer can still book — see the capacity comment on
      // CreateBookingInput.status in bookingService.ts.
      const second = await bookingService.createBooking({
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

  describe("markPaid", () => {
    it("sets paid to true", async () => {
      const slot = await createSlot();
      const booking = await bookingService.createBooking({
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
        slotId: slot.id,
        customerName: "Jane",
        customerEmail: "jane@example.com",
      });
      await bookingService.createBooking({
        slotId: slot.id,
        customerName: "Bob",
        customerEmail: "bob@example.com",
      });

      const janeBookings = await bookingService.listBookingsByEmail("jane@example.com");
      expect(janeBookings).toHaveLength(1);
      expect(janeBookings[0].customerEmail).toBe("jane@example.com");
    });
  });
});
