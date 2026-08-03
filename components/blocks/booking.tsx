import { BookingForm, type BookableSlot } from "@/features/booking";

type BookingProps = {
  slots: BookableSlot[];
};

export function Booking({ slots }: BookingProps) {
  return (
    <section id="booking" className="mx-auto max-w-5xl px-6 py-20">
      <h2 className="text-foreground text-3xl font-semibold tracking-tight">Book an appointment</h2>
      <div className="mt-10">
        <BookingForm slots={slots} />
      </div>
    </section>
  );
}
