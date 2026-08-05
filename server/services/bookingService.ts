import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/prisma";

export class BookingSlotNotFoundError extends Error {
  constructor(slotId: string) {
    super(`Availability slot ${slotId} does not exist.`);
    this.name = "BookingSlotNotFoundError";
  }
}

export class BookingSlotFullError extends Error {
  constructor(slotId: string) {
    super(`Availability slot ${slotId} is fully booked.`);
    this.name = "BookingSlotFullError";
  }
}

export class SlotHasBookingsError extends Error {
  constructor(slotId: string) {
    super(`Availability slot ${slotId} still has active bookings.`);
    this.name = "SlotHasBookingsError";
  }
}

type AvailableSlot = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  remainingCapacity: number;
};

// No longer filtered by service: a slot is a unit of the business's time, and
// every service competes for the same chair. Which services fit a given slot is
// a duration question, answered in features/booking/api/get-available-slots.ts
// where config/content/services.ts is in scope.
async function listAvailableSlots(): Promise<AvailableSlot[]> {
  const slots = await prisma.availabilitySlot.findMany({
    where: {
      startsAt: { gt: new Date() },
    },
    include: {
      _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
    },
    orderBy: { startsAt: "asc" },
  });

  return slots
    .map((slot) => ({
      id: slot.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      remainingCapacity: slot.capacity - slot._count.bookings,
    }))
    .filter((slot) => slot.remainingCapacity > 0);
}

type CreateBookingInput = {
  slotId: string;
  serviceSlug: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  // Defaults to CONFIRMED. Pass PENDING_PAYMENT when the "payments" feature
  // requires a deposit — the slot's remaining capacity only ever counts
  // CONFIRMED bookings (see listAvailableSlots), so a PENDING_PAYMENT booking
  // does not hold the slot for other customers. That's a deliberate
  // simplification, not an oversight: holding slots hostage to an incomplete
  // checkout would need a reservation/expiry mechanism this starter kit
  // doesn't build. Fine for low-contention small-business booking volume.
  status?: "CONFIRMED" | "PENDING_PAYMENT";
};

async function createBooking(input: CreateBookingInput) {
  return prisma.$transaction(
    async (tx) => {
      const slot = await tx.availabilitySlot.findUnique({
        where: { id: input.slotId },
        include: {
          _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
        },
      });

      if (!slot) {
        throw new BookingSlotNotFoundError(input.slotId);
      }

      if (slot._count.bookings >= slot.capacity) {
        throw new BookingSlotFullError(input.slotId);
      }

      return tx.booking.create({
        data: {
          slotId: input.slotId,
          serviceSlug: input.serviceSlug,
          customerName: input.customerName,
          customerEmail: input.customerEmail,
          customerPhone: input.customerPhone,
          status: input.status ?? "CONFIRMED",
        },
        include: { slot: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

function getSlotById(id: string) {
  return prisma.availabilitySlot.findUnique({ where: { id } });
}

function attachCheckoutSession(bookingId: string, stripeCheckoutSessionId: string) {
  return prisma.booking.update({
    where: { id: bookingId },
    data: { stripeCheckoutSessionId },
  });
}

// Idempotent: if the Stripe webhook redelivers the same event (Stripe does
// not guarantee exactly-once delivery), a booking already confirmed simply
// isn't found again and this is a no-op.
async function confirmBookingPayment(stripeCheckoutSessionId: string) {
  const booking = await prisma.booking.findFirst({
    where: { stripeCheckoutSessionId, status: "PENDING_PAYMENT" },
  });

  if (!booking) {
    return null;
  }

  return prisma.booking.update({
    where: { id: booking.id },
    // paid: true here too — an UPFRONT deposit collected via Stripe counts
    // as paid the same as a manually-marked in-person payment does.
    data: { status: "CONFIRMED", paid: true },
    include: { slot: true },
  });
}

function listAllBookings() {
  return prisma.booking.findMany({
    include: { slot: true },
    // id breaks the tie so the order is at least *stable*: createdAt is
    // timestamp(3), and two rows written in the same millisecond would
    // otherwise come back in whatever order Postgres feels like, reshuffling
    // between page loads. cuid() is not guaranteed sortable, so this fixes
    // determinism, not chronology — within one millisecond either order is
    // defensible, but flipping between refreshes is not.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

// For the optional "customerAccounts" feature — a customer only ever sees
// their own history, matched by email (no relation to Customer is modeled;
// a guest booking still shows up once they sign up with the same email).
function listBookingsByEmail(email: string) {
  return prisma.booking.findMany({
    where: { customerEmail: email },
    include: { slot: true },
    // id breaks the tie so the order is at least *stable*: createdAt is
    // timestamp(3), and two rows written in the same millisecond would
    // otherwise come back in whatever order Postgres feels like, reshuffling
    // between page loads. cuid() is not guaranteed sortable, so this fixes
    // determinism, not chronology — within one millisecond either order is
    // defensible, but flipping between refreshes is not.
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
  });
}

function cancelBooking(id: string) {
  return prisma.booking.update({
    where: { id },
    data: { status: "CANCELLED" },
  });
}

// For PaymentSettings.timing === AFTER_SERVICE: staff mark payment collected
// in person from the dashboard, since there's no Stripe Checkout at booking
// time to confirm it automatically.
function markPaid(id: string) {
  return prisma.booking.update({
    where: { id },
    data: { paid: true },
  });
}

// ---------------------------------------------------------------------------
// Availability management (admin)
// ---------------------------------------------------------------------------

type AdminSlot = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  capacity: number;
  activeBookings: number;
};

/**
 * Slots from `since` onward, with a live booking count so the dashboard can
 * show what is spoken for and refuse to delete it. Past slots are excluded:
 * they are immutable history and would bury the part staff can still act on.
 */
async function listUpcomingSlots(since: Date = new Date()): Promise<AdminSlot[]> {
  const slots = await prisma.availabilitySlot.findMany({
    where: { startsAt: { gte: since } },
    include: {
      _count: { select: { bookings: { where: { status: { not: "CANCELLED" } } } } },
    },
    orderBy: { startsAt: "asc" },
  });

  return slots.map((slot) => ({
    id: slot.id,
    startsAt: slot.startsAt,
    endsAt: slot.endsAt,
    capacity: slot.capacity,
    activeBookings: slot._count.bookings,
  }));
}

type NewSlot = { startsAt: Date; endsAt: Date };

/**
 * Insert slots, skipping any that already exist.
 *
 * `startsAt` is now unique, so a duplicate is a constraint violation rather
 * than a silent doubling of capacity. `skipDuplicates` lets the database be the
 * arbiter instead of a read-then-filter that could race with another admin
 * generating an overlapping range at the same moment.
 */
async function createSlots(
  slots: NewSlot[],
  capacity: number,
): Promise<{ created: number; skipped: number }> {
  if (slots.length === 0) return { created: 0, skipped: 0 };

  const { count } = await prisma.availabilitySlot.createMany({
    data: slots.map((slot) => ({ ...slot, capacity })),
    skipDuplicates: true,
  });

  return { created: count, skipped: slots.length - count };
}

/**
 * Remove a slot, refusing if anyone still holds it.
 *
 * Booking.slotId is a required relation with no cascade, so deleting a booked
 * slot would either fail at the database or orphan a customer's appointment.
 * Cancelled bookings don't count — those are already released.
 */
async function deleteSlot(id: string): Promise<{ removedCancelledBookings: number }> {
  return prisma.$transaction(async (tx) => {
    const slot = await tx.availabilitySlot.findUnique({
      where: { id },
      include: {
        _count: { select: { bookings: { where: { status: { not: "CANCELLED" } } } } },
      },
    });

    if (!slot) throw new BookingSlotNotFoundError(id);
    if (slot._count.bookings > 0) throw new SlotHasBookingsError(id);

    // A cancelled booking still holds the foreign key, so the delete below
    // fails at the database while any exist — the status is irrelevant to the
    // constraint. They are removed with the slot rather than blocking it:
    // once the time is gone, "booked this slot, then cancelled" points at a
    // slot that no longer exists, and listAllBookings renders bookings by
    // joining their slot, so it could not display them anyway. The count is
    // returned so the caller can say plainly what was removed.
    const { count } = await tx.booking.deleteMany({
      where: { slotId: id, status: "CANCELLED" },
    });

    await tx.availabilitySlot.delete({ where: { id } });

    return { removedCancelledBookings: count };
  });
}

export const bookingService = {
  listAvailableSlots,
  listUpcomingSlots,
  createSlots,
  deleteSlot,
  getSlotById,
  createBooking,
  attachCheckoutSession,
  confirmBookingPayment,
  listAllBookings,
  listBookingsByEmail,
  cancelBooking,
  markPaid,
};
