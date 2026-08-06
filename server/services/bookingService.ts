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

/**
 * Raised when a booking could not be completed because concurrent attempts kept
 * colliding, even after retries.
 *
 * Distinct from BookingSlotFullError: the slot may well still have room, we
 * just could not get a clean write. The customer should be told to try again,
 * not that the time is gone.
 */
export class BookingContentionError extends Error {
  constructor(slotId: string) {
    super(`Could not complete a booking for slot ${slotId} — too much contention.`);
    this.name = "BookingContentionError";
  }
}

export class SlotHasBookingsError extends Error {
  constructor(slotId: string) {
    super(`Availability slot ${slotId} still has active bookings.`);
    this.name = "SlotHasBookingsError";
  }
}

/**
 * The booking a dashboard action referred to is no longer in the table — the
 * two-tabs case, where the list on screen is a snapshot someone else has moved
 * on from.
 */
export class BookingNotFoundError extends Error {
  constructor(id: string) {
    super(`Booking ${id} not found`);
    this.name = "BookingNotFoundError";
  }
}

/**
 * Prisma's "record required but not found", however the pg driver adapter
 * wraps it — checked structurally for the same reason isWriteConflict below
 * is, since the adapter can surface one failure in more than one shape.
 */
function isRecordNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}

type AvailableSlot = {
  id: string;
  startsAt: Date;
  endsAt: Date;
  remainingCapacity: number;
};

/**
 * How far ahead the public booking calendar looks, and the hard row cap.
 *
 * Both matter because every slot returned here is serialised into the HTML of
 * every page render. A practice that generates a year of availability would
 * otherwise ship thousands of rows to every visitor — measured at ~181KB for a
 * single month, scaling linearly. Nobody books eleven months out, so the
 * horizon costs nothing real and bounds the payload.
 */
const PUBLIC_BOOKING_HORIZON_DAYS = 60;
const PUBLIC_SLOT_LIMIT = 500;

// No longer filtered by service: a slot is a unit of the business's time, and
// every service competes for the same chair. Which services fit a given slot is
// a duration question, answered in features/booking/api/get-available-slots.ts
// where config/content/services.ts is in scope.
async function listAvailableSlots(
  horizonDays: number = PUBLIC_BOOKING_HORIZON_DAYS,
): Promise<AvailableSlot[]> {
  const now = new Date();
  const horizon = new Date(now.getTime() + horizonDays * 86_400_000);

  const slots = await prisma.availabilitySlot.findMany({
    where: {
      startsAt: { gt: now, lte: horizon },
    },
    take: PUBLIC_SLOT_LIMIT,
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

/**
 * Is this the database telling us two transactions collided?
 *
 * Checked by shape rather than by one code because Prisma 7 surfaces it two
 * ways under the pg driver adapter: usually PrismaClientKnownRequestError with
 * code P2034, but sometimes a raw DriverAdapterError carrying
 * "TransactionWriteConflict" and no code at all. Matching only P2034 misses
 * roughly a third of them, which is how four concurrent bookings for one slot
 * produced three HTTP 500s.
 */
function isWriteConflict(error: unknown): boolean {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    return error.code === "P2034";
  }
  if (error instanceof Error) {
    return (
      error.name === "DriverAdapterError" &&
      /TransactionWriteConflict|write conflict|deadlock/i.test(
        `${error.message}${"cause" in error ? ` ${String(error.cause)}` : ""}`,
      )
    );
  }
  return false;
}

const WRITE_CONFLICT_RETRIES = 4;

/**
 * Create a booking, retrying if the serializable transaction collides.
 *
 * The isolation level is what makes capacity trustworthy, and its cost is that
 * simultaneous attempts on the same slot abort each other. That abort is
 * transient and meaningless to a customer: on retry the winning booking is
 * committed, so the loser gets a clean BookingSlotFullError (a 409 saying the
 * time was taken) instead of a 500.
 *
 * Backoff is jittered so retries don't march in lockstep and collide again.
 */
async function createBooking(input: CreateBookingInput) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await createBookingOnce(input);
    } catch (error) {
      if (!isWriteConflict(error)) {
        throw error;
      }
      if (attempt >= WRITE_CONFLICT_RETRIES) {
        // Retries exhausted. Never let the raw driver error escape — that is
        // what produced HTTP 500s before, and a 500 tells the customer nothing
        // they can act on.
        throw new BookingContentionError(input.slotId);
      }
      const backoffMs = 15 * 2 ** attempt + Math.random() * 20;
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
}

function createBookingOnce(input: CreateBookingInput) {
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

/**
 * The dashboard bookings list.
 *
 * Capped and counted rather than unbounded: a practice doing twenty
 * appointments a day has seven thousand rows after a year, and rendering all of
 * them makes the page slower every week it operates. The count tells staff what
 * they are not seeing.
 */
const BOOKINGS_PAGE_SIZE = 100;

/**
 * The booking behind a Checkout Session, whatever its status.
 *
 * confirmBookingPayment deliberately returns null once a booking is already
 * confirmed — that is what makes it idempotent against Stripe's redelivery.
 * But a retry still needs to reach the booking to finish the *email*, so this
 * exists alongside it rather than weakening that contract.
 */
function findBookingByCheckoutSession(stripeCheckoutSessionId: string) {
  return prisma.booking.findFirst({
    where: { stripeCheckoutSessionId },
    include: { slot: true },
  });
}

/** Marks the confirmation email as delivered, so no retry sends it twice. */
function markConfirmationEmailSent(id: string) {
  return prisma.booking.update({
    where: { id },
    data: { confirmationEmailSentAt: new Date() },
  });
}

async function listAllBookings(limit: number = BOOKINGS_PAGE_SIZE) {
  const [bookings, total] = await Promise.all([
    prisma.booking.findMany({
      include: { slot: true },
      take: limit,
      // id breaks the tie so the order is at least *stable*: createdAt is
      // timestamp(3), and two rows written in the same millisecond would
      // otherwise come back in whatever order Postgres feels like, reshuffling
      // between page loads. cuid() is not guaranteed sortable, so this fixes
      // determinism, not chronology — within one millisecond either order is
      // defensible, but flipping between refreshes is not.
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    }),
    prisma.booking.count(),
  ]);

  return { bookings, total };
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

async function cancelBooking(id: string) {
  try {
    return await prisma.booking.update({ where: { id }, data: { status: "CANCELLED" } });
  } catch (error) {
    if (isRecordNotFound(error)) throw new BookingNotFoundError(id);
    throw error;
  }
}

// For PaymentSettings.timing === AFTER_SERVICE: staff mark payment collected
// in person from the dashboard, since there's no Stripe Checkout at booking
// time to confirm it automatically.
async function markPaid(id: string) {
  try {
    return await prisma.booking.update({ where: { id }, data: { paid: true } });
  } catch (error) {
    if (isRecordNotFound(error)) throw new BookingNotFoundError(id);
    throw error;
  }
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
const ADMIN_SLOT_PAGE_SIZE = 300;

async function listUpcomingSlots(
  since: Date = new Date(),
  limit: number = ADMIN_SLOT_PAGE_SIZE,
): Promise<{ slots: AdminSlot[]; total: number }> {
  const [slots, total] = await Promise.all([
    prisma.availabilitySlot.findMany({
      where: { startsAt: { gte: since } },
      take: limit,
      include: {
        _count: { select: { bookings: { where: { status: { not: "CANCELLED" } } } } },
      },
      orderBy: { startsAt: "asc" },
    }),
    prisma.availabilitySlot.count({ where: { startsAt: { gte: since } } }),
  ]);

  return {
    slots: slots.map((slot) => ({
      id: slot.id,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      capacity: slot.capacity,
      activeBookings: slot._count.bookings,
    })),
    total,
  };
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
  findBookingByCheckoutSession,
  markConfirmationEmailSent,
  listAllBookings,
  listBookingsByEmail,
  cancelBooking,
  markPaid,
};
