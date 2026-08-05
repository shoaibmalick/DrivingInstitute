import { services } from "@/config/content/services";
import { bookingService } from "@/server/services/bookingService";

export type BookableSlot = {
  id: string;
  startsAt: string;
  endsAt: string;
  /** Minutes the slot runs for — a longer service cannot use it. */
  durationMinutes: number;
  /**
   * Slugs of the services that fit inside this slot.
   *
   * A slot is a unit of the business's time, not of a service, so which
   * services it can host is a duration question rather than an ownership one.
   * Precomputed here because config/content/services.ts is the source of
   * durations and the booking form should not have to re-derive it.
   */
  fitsServiceSlugs: string[];
};

export async function getAvailableSlots(): Promise<BookableSlot[]> {
  const slots = await bookingService.listAvailableSlots();

  return slots.map((slot) => {
    const durationMinutes = Math.round((slot.endsAt.getTime() - slot.startsAt.getTime()) / 60_000);

    return {
      id: slot.id,
      startsAt: slot.startsAt.toISOString(),
      endsAt: slot.endsAt.toISOString(),
      durationMinutes,
      fitsServiceSlugs: services
        .filter((service) => service.durationMinutes <= durationMinutes)
        .map((service) => service.slug),
    };
  });
}
