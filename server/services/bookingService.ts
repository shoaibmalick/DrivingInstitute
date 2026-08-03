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
        },
        include: { slot: true },
      });
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
  );
}

function listAllBookings() {
  return prisma.booking.findMany({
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

export const bookingService = {
  listAvailableSlots,
  createBooking,
  listAllBookings,
  cancelBooking,
};
