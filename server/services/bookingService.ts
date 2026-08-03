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

type AvailableSlot = {
  id: string;
  serviceSlug: string;
  startsAt: Date;
  endsAt: Date;
  remainingCapacity: number;
};

async function listAvailableSlots(serviceSlug?: string): Promise<AvailableSlot[]> {
  const slots = await prisma.availabilitySlot.findMany({
    where: {
      startsAt: { gt: new Date() },
      ...(serviceSlug ? { serviceSlug } : {}),
    },
    include: {
      _count: { select: { bookings: { where: { status: "CONFIRMED" } } } },
    },
    orderBy: { startsAt: "asc" },
  });

  return slots
    .map((slot) => ({
      id: slot.id,
      serviceSlug: slot.serviceSlug,
      startsAt: slot.startsAt,
      endsAt: slot.endsAt,
      remainingCapacity: slot.capacity - slot._count.bookings,
    }))
    .filter((slot) => slot.remainingCapacity > 0);
}

type CreateBookingInput = {
  slotId: string;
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
    orderBy: { createdAt: "desc" },
  });
}

// For the optional "customerAccounts" feature — a customer only ever sees
// their own history, matched by email (no relation to Customer is modeled;
// a guest booking still shows up once they sign up with the same email).
function listBookingsByEmail(email: string) {
  return prisma.booking.findMany({
    where: { customerEmail: email },
    include: { slot: true },
    orderBy: { createdAt: "desc" },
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

export const bookingService = {
  listAvailableSlots,
  getSlotById,
  createBooking,
  attachCheckoutSession,
  confirmBookingPayment,
  listAllBookings,
  listBookingsByEmail,
  cancelBooking,
  markPaid,
};
