import type { Service } from "@/config/schema/content.schema";
import { BookingForm, type BookableSlot } from "@/features/booking";

type BookingProps = {
  slots: BookableSlot[];
  /** Every service, not just the ones with availability — the form lists them
   *  all so a visitor can say what they want even when nothing is bookable. */
  services: Service[];
  timezone: string;
};

export function Booking({ slots, services, timezone }: BookingProps) {
  return (
    <section id="booking" className="mx-auto max-w-5xl px-6 py-20">
      <h2 className="text-foreground text-3xl font-semibold tracking-tight">Book an appointment</h2>
      <div className="mt-10">
        <BookingForm slots={slots} services={services} timezone={timezone} />
      </div>
    </section>
  );
}
