"use client";

import { useState } from "react";

import type { CreateEnrolmentEnquiryInput } from "../schema/enrolment-enquiry.schema";

type EnrolmentSubmitState =
  | { status: "idle" }
  | { status: "submitting" }
  | { status: "success" }
  | { status: "error"; message: string };

export function useEnrolmentSubmit() {
  const [state, setState] = useState<EnrolmentSubmitState>({ status: "idle" });

  async function submit(input: CreateEnrolmentEnquiryInput) {
    setState({ status: "submitting" });

    try {
      const response = await fetch("/api/enrolment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        const message =
          typeof body?.error === "string"
            ? body.error
            : "Something went wrong. Please try again, or give us a call.";
        setState({ status: "error", message });
        return;
      }

      setState({ status: "success" });
    } catch {
      setState({
        status: "error",
        message: "Network error. Please try again, or give us a call.",
      });
    }
  }

  return { state, submit };
}
