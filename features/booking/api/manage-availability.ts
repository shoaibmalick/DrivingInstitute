"use server";

import { revalidatePath } from "next/cache";
import { auth } from "@/auth";
import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import {
  bookingService,
  SlotHasBookingsError,
  BookingSlotNotFoundError,
} from "@/server/services/bookingService";
import { buildSlots } from "./build-slots";
import {
  deleteAvailabilitySchema,
  generateAvailabilitySchema,
} from "../schema/availability.schema";

export type AvailabilityActionResult = { ok: true; message: string } | { ok: false; error: string };

/**
 * Stricter than the `if (!session)` check the older admin actions use.
 *
 * Customer accounts are a separate credential space sharing one NextAuth
 * instance, so a signed-in *customer* has a session too and would pass a bare
 * truthiness check. proxy.ts already gates /dashboard by role, but these
 * actions are the last line of defence if that ever changes.
 */
async function requireAdmin(): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    throw new Error("Unauthorized");
  }
}

export async function generateAvailabilityAction(
  input: unknown,
): Promise<AvailabilityActionResult> {
  await requireAdmin();

  const parsed = generateAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Those settings aren't valid." };
  }

  const known = new Map(services.map((service) => [service.slug, service]));
  const unknownSlug = parsed.data.serviceSlugs.find((slug) => !known.has(slug));
  if (unknownSlug) {
    return { ok: false, error: `Unknown service "${unknownSlug}".` };
  }

  const slots = buildSlots({
    serviceSlugs: parsed.data.serviceSlugs,
    from: parsed.data.from,
    to: parsed.data.to,
    weekdays: parsed.data.weekdays,
    times: parsed.data.times,
    durationByServiceSlug: Object.fromEntries(
      parsed.data.serviceSlugs.map((slug) => [slug, known.get(slug)!.durationMinutes]),
    ),
    // Opening hours are wall-clock times at the practice, not at whatever
    // timezone the server happens to run in.
    timeZone: siteConfig.business.timezone,
  });

  if (slots.length === 0) {
    return { ok: false, error: "That range produced no slots — check the weekdays and dates." };
  }

  const { created, skipped } = await bookingService.createSlots(slots, parsed.data.capacity);

  revalidatePath("/dashboard/availability");
  revalidatePath("/");

  return {
    ok: true,
    message:
      skipped > 0
        ? `Added ${created} slots. Skipped ${skipped} that already existed.`
        : `Added ${created} slots.`,
  };
}

export async function deleteAvailabilityAction(input: unknown): Promise<AvailabilityActionResult> {
  await requireAdmin();

  const parsed = deleteAvailabilitySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: "That slot reference isn't valid." };
  }

  let removedCancelledBookings = 0;
  try {
    ({ removedCancelledBookings } = await bookingService.deleteSlot(parsed.data.slotId));
  } catch (error) {
    if (error instanceof SlotHasBookingsError) {
      return { ok: false, error: "That slot has a booking — cancel the booking first." };
    }
    if (error instanceof BookingSlotNotFoundError) {
      return { ok: false, error: "That slot no longer exists." };
    }
    throw error;
  }

  revalidatePath("/dashboard/availability");
  revalidatePath("/");

  return {
    ok: true,
    message:
      removedCancelledBookings > 0
        ? `Slot removed, along with ${removedCancelledBookings} cancelled booking${
            removedCancelledBookings === 1 ? "" : "s"
          } that referenced it.`
        : "Slot removed.",
  };
}

/** Read side for the dashboard page. */
export async function listUpcomingAvailability() {
  await requireAdmin();
  return bookingService.listUpcomingSlots();
}
