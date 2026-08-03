"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { isFeatureEnabled } from "@/lib/features";
import type { BookableSlot } from "../api/get-available-slots";
import { useBookingSubmit } from "../hooks/use-booking-submit";
import { createBookingSchema, type CreateBookingInput } from "../schema/booking.schema";

type BookingFormProps = {
  slots: BookableSlot[];
};

export function BookingForm({ slots }: BookingFormProps) {
  const { state, submit } = useBookingSubmit();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateBookingInput>({
    resolver: zodResolver(createBookingSchema),
  });

  if (state.status === "success") {
    return (
      <div className="flex flex-col gap-2">
        <p className="text-foreground text-sm">
          Thanks — your appointment is confirmed. We&apos;ve sent a confirmation to your email.
        </p>
        {isFeatureEnabled("customerAccounts") && (
          <p className="text-muted-foreground text-sm">
            <Link href="/account/signup" className="text-primary underline">
              Create an account
            </Link>{" "}
            to view and manage your bookings anytime.
          </p>
        )}
      </div>
    );
  }

  if (state.status === "redirecting") {
    return (
      <p className="text-foreground text-sm">
        Redirecting you to a secure payment page to confirm your deposit…
      </p>
    );
  }

  if (slots.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No availability right now — please call us to book.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex max-w-md flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="slotId" className="text-foreground text-sm font-medium">
          Appointment
        </label>
        <select
          id="slotId"
          {...register("slotId")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
          defaultValue=""
        >
          <option value="" disabled>
            Select a time
          </option>
          {slots.map((slot) => (
            <option key={slot.id} value={slot.id}>
              {slot.serviceName} — {formatDateTime(new Date(slot.startsAt))}
            </option>
          ))}
        </select>
        {errors.slotId && <p className="text-destructive text-xs">{errors.slotId.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="customerName" className="text-foreground text-sm font-medium">
          Name
        </label>
        <input
          id="customerName"
          {...register("customerName")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.customerName && (
          <p className="text-destructive text-xs">{errors.customerName.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="customerEmail" className="text-foreground text-sm font-medium">
          Email
        </label>
        <input
          id="customerEmail"
          type="email"
          {...register("customerEmail")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.customerEmail && (
          <p className="text-destructive text-xs">{errors.customerEmail.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="customerPhone" className="text-foreground text-sm font-medium">
          Phone (optional)
        </label>
        <input
          id="customerPhone"
          {...register("customerPhone")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
      </div>

      {state.status === "error" && <p className="text-destructive text-sm">{state.message}</p>}

      <Button type="submit" disabled={isSubmitting || state.status === "submitting"}>
        {isSubmitting || state.status === "submitting" ? "Booking…" : "Book appointment"}
      </Button>
    </form>
  );
}
