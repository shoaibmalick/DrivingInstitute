"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { HoneypotInput } from "@/components/ui/honeypot-input";
import { useScrollIntoViewWhen } from "@/hooks/use-scroll-into-view-when";
import { HONEYPOT_FIELD } from "@/lib/honeypot";
import { formatPhoneInput, PHONE_FORMAT, PHONE_MAX_LENGTH } from "@/lib/phone";
import { useLeadSubmit } from "../hooks/use-lead-submit";
import { createLeadSchema, type CreateLeadInput } from "../schema/lead.schema";

export function LeadForm() {
  const { state, submit } = useLeadSubmit();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeadInput>({
    resolver: zodResolver(createLeadSchema),
  });

  // Registered once so the masking onChange can call RHF's handler after
  // rewriting the value.
  const phoneField = register("phone");

  // The confirmation replaces the form; without this it lands above the fold.
  const resultRef = useScrollIntoViewWhen<HTMLParagraphElement>(state.status === "success");

  if (state.status === "success") {
    return (
      <p ref={resultRef} className="text-foreground text-sm">
        Thanks for reaching out — we&apos;ll get back to you shortly.
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit(submit)} className="flex max-w-md flex-col gap-4">
      <HoneypotInput registration={register(HONEYPOT_FIELD)} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-foreground text-sm font-medium">
          Name
        </label>
        <input
          id="name"
          {...register("name")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-foreground text-sm font-medium">
          Email
        </label>
        <input
          id="email"
          type="email"
          {...register("email")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="phone" className="text-foreground text-sm font-medium">
          Phone (optional)
        </label>
        <input
          id="phone"
          {...phoneField}
          // Masks as you type: enter digits, the punctuation appears.
          onChange={(event) => {
            event.target.value = formatPhoneInput(event.target.value);
            void phoneField.onChange(event);
          }}
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={PHONE_MAX_LENGTH}
          placeholder={PHONE_FORMAT}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.phone && <p className="text-destructive text-sm">{errors.phone.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="message" className="text-foreground text-sm font-medium">
          Message
        </label>
        <textarea
          id="message"
          rows={4}
          {...register("message")}
          className="border-border bg-background rounded-lg border px-3 py-2 text-sm"
        />
        {errors.message && <p className="text-destructive text-xs">{errors.message.message}</p>}
      </div>

      {state.status === "error" && <p className="text-destructive text-sm">{state.message}</p>}

      <Button type="submit" disabled={isSubmitting || state.status === "submitting"}>
        {isSubmitting || state.status === "submitting" ? "Sending…" : "Send message"}
      </Button>
    </form>
  );
}
