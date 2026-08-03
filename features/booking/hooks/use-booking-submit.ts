"use client";

import { useState } from "react";
import type { CreateBookingInput } from "../schema/booking.schema";

type BookingSubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "redirecting" }
  | { status: "error"; message: string };

export function useBookingSubmit() {
  const [state, setState] = useState<BookingSubmitState>({ status: "idle" });

  async function submit(input: CreateBookingInput) {
    setState({ status: "submitting" });

    try {
      const response = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      const body = await response.json().catch(() => null);

      if (!response.ok) {
        const message =
          typeof body?.error === "string" ? body.error : "Something went wrong. Please try again.";
        setState({ status: "error", message });
        return;
      }

      if (typeof body?.checkoutUrl === "string") {
        setState({ status: "redirecting" });
        window.location.href = body.checkoutUrl;
        return;
      }

      setState({ status: "success" });
    } catch {
      setState({ status: "error", message: "Network error. Please try again." });
    }
  }

  return { state, submit };
}
