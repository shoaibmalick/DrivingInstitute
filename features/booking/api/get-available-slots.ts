import { services } from "@/config/content/services";
import { bookingService } from "@/server/services/bookingService";

export type BookableSlot = {
  id: string;
  serviceSlug: string;
  serviceName: string;
  startsAt: string;
  endsAt: string;
};

export async function getAvailableSlots(): Promise<BookableSlot[]> {
  const slots = await bookingService.listAvailableSlots();
  const serviceBySlug = new Map(services.map((service) => [service.slug, service]));

  const bookableSlots: BookableSlot[] = [];
  for (const slot of slots) {
    const service = serviceBySlug.get(slot.serviceSlug);
    if (!service) continue;

    bookableSlots.push({
      id: slot.id,
      serviceSlug: slot.serviceSlug,
      serviceName: service.name,
      startsAt: slot.startsAt.toISOString(),
      endsAt: slot.endsAt.toISOString(),
    });
  }

  return bookableSlots;
}
