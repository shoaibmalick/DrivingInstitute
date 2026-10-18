"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { HoneypotInput } from "@/components/ui/honeypot-input";
import { useScrollIntoViewWhen } from "@/hooks/use-scroll-into-view-when";
import { HONEYPOT_FIELD } from "@/lib/honeypot";
import { formatPhoneInput, PHONE_FORMAT, PHONE_MAX_LENGTH } from "@/lib/phone";

import { useEnrolmentSubmit } from "../hooks/use-enrolment-submit";
import { LESSON_PREFIX, PACKAGE_PREFIX, type InterestOption } from "../interest";
import {
  MAX_START_DATE_MONTHS,
  type CreateEnrolmentEnquiryInput,
} from "../schema/enrolment-enquiry.schema";

/**
 * The enrolment enquiry form.
 *
 * ## Why "interest" is one field rather than two
 *
 * The server accepts a `packageTier` OR a `serviceSlug`, never both, and
 * refuses an enquiry carrying neither. Modelling that as two separate controls
 * would mean policing the exclusivity in the UI — one clearing the other,
 * error states for "you picked both" — and getting it subtly wrong.
 *
 * A single list whose options encode their own kind makes the invalid states
 * unrepresentable: you cannot pick two things from one select. The mapping back
 * to the wire shape happens in `toEnquiry` below. The server still enforces the
 * rule, because a form is a convenience and anything can POST.
 */

const formSchema = z.object({
  interest: z.string().min(1, "Let us know what you're interested in"),
  name: z.string().trim().min(1, "Your name, please").max(200),
  email: z.email("A valid email, so we can reply"),
  phone: z.string().trim().min(1, "A number we can reach you on"),
  preferredStartDate: z.string().optional(),
  pickupLocation: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(4000).optional(),
  [HONEYPOT_FIELD]: z.string().max(200).optional(),
});

type EnrolmentFormValues = z.infer<typeof formSchema>;

function toEnquiry(values: EnrolmentFormValues): CreateEnrolmentEnquiryInput {
  const isPackage = values.interest.startsWith(PACKAGE_PREFIX);

  return {
    name: values.name,
    email: values.email,
    phone: values.phone,
    packageTier: isPackage
      ? (values.interest.slice(PACKAGE_PREFIX.length) as CreateEnrolmentEnquiryInput["packageTier"])
      : undefined,
    serviceSlug: isPackage ? undefined : values.interest.slice(LESSON_PREFIX.length),
    preferredStartDate: values.preferredStartDate || undefined,
    pickupLocation: values.pickupLocation || undefined,
    notes: values.notes || undefined,
    [HONEYPOT_FIELD]: values[HONEYPOT_FIELD],
  } as CreateEnrolmentEnquiryInput;
}

/** Today in Toronto, so the picker cannot offer a date that is already past. */
function todayInToronto(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function maxStartDate(): string {
  const limit = new Date();
  limit.setUTCMonth(limit.getUTCMonth() + MAX_START_DATE_MONTHS);
  return limit.toISOString().slice(0, 10);
}

const FIELD_CLASS = "border-border bg-background rounded-lg border px-3 py-2 text-sm";

export function EnrolmentForm({
  options,
  /**
   * Preselects the list, so "Enquire about Gold" on the packages page arrives
   * here with Gold already chosen. Validated against `options` below rather
   * than trusted: it comes from the query string, and a stale or hand-edited
   * link must not preselect something that no longer exists.
   */
  initialInterest,
  /**
   * Prefills the notes, e.g. "I'd like 4 hours of lessons." from the hours
   * planner. Ordinary editable text the visitor can change or clear; the page
   * builds it from a validated number, never from the raw query string.
   */
  initialNotes,
}: {
  options: InterestOption[];
  initialInterest?: string;
  initialNotes?: string;
}) {
  const { state, submit } = useEnrolmentSubmit();

  const preselected =
    initialInterest && options.some((option) => option.value === initialInterest)
      ? initialInterest
      : "";

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<EnrolmentFormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { interest: preselected, notes: initialNotes ?? "" },
  });

  const phoneField = register("phone");

  // The confirmation replaces the form; without this it lands above the fold.
  const resultRef = useScrollIntoViewWhen<HTMLDivElement>(state.status === "success");

  const packages = options.filter((option) => option.group === "package");
  const lessons = options.filter((option) => option.group === "lesson");

  if (state.status === "success") {
    return (
      <div ref={resultRef} className="border-border bg-secondary rounded-xl border p-6">
        <p className="text-foreground text-base font-medium">Thanks — we&apos;ve got that.</p>
        <p className="text-muted-foreground mt-2 text-sm">
          One of our team will call you to talk it through and arrange your lessons around your
          schedule. Nothing is booked until we&apos;ve spoken.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit((values) => submit(toEnquiry(values)))}
      className="flex flex-col gap-5"
    >
      <HoneypotInput registration={register(HONEYPOT_FIELD)} />

      <div className="flex flex-col gap-1.5">
        <label htmlFor="interest" className="text-foreground text-sm font-medium">
          What are you interested in?
        </label>
        <select id="interest" {...register("interest")} className={FIELD_CLASS}>
          <option value="">Choose a package or lesson…</option>
          {packages.length > 0 && (
            <optgroup label="BDE course packages">
              {packages.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          )}
          {lessons.length > 0 && (
            <optgroup label="Individual lessons">
              {lessons.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {errors.interest && <p className="text-destructive text-xs">{errors.interest.message}</p>}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-foreground text-sm font-medium">
          Name
        </label>
        <input id="name" autoComplete="name" {...register("name")} className={FIELD_CLASS} />
        {errors.name && <p className="text-destructive text-xs">{errors.name.message}</p>}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="text-foreground text-sm font-medium">
            Email
          </label>
          <input
            id="email"
            type="email"
            autoComplete="email"
            {...register("email")}
            className={FIELD_CLASS}
          />
          {errors.email && <p className="text-destructive text-xs">{errors.email.message}</p>}
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="phone" className="text-foreground text-sm font-medium">
            Phone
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
            className={FIELD_CLASS}
          />
          {errors.phone && <p className="text-destructive text-xs">{errors.phone.message}</p>}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="preferredStartDate" className="text-foreground text-sm font-medium">
          Preferred start date <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <input
          id="preferredStartDate"
          type="date"
          min={todayInToronto()}
          max={maxStartDate()}
          {...register("preferredStartDate")}
          className={FIELD_CLASS}
        />
        <p className="text-muted-foreground text-xs">
          Not sure yet? Leave it blank — we&apos;ll work it out when we call.
        </p>
        {errors.preferredStartDate && (
          <p className="text-destructive text-xs">{errors.preferredStartDate.message}</p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="pickupLocation" className="text-foreground text-sm font-medium">
          Where should we pick you up?{" "}
          <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <input
          id="pickupLocation"
          placeholder="Postal code or neighbourhood"
          {...register("pickupLocation")}
          className={FIELD_CLASS}
        />
        <p className="text-muted-foreground text-xs">
          Pickup and drop-off is included in every package. Cost depends on where we&apos;re
          collecting you from, so this helps us quote you on the call.
        </p>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="notes" className="text-foreground text-sm font-medium">
          Anything else? <span className="text-muted-foreground font-normal">(optional)</span>
        </label>
        <textarea id="notes" rows={4} {...register("notes")} className={FIELD_CLASS} />
      </div>

      {state.status === "error" && <p className="text-destructive text-sm">{state.message}</p>}

      <Button type="submit" size="lg" disabled={isSubmitting || state.status === "submitting"}>
        {isSubmitting || state.status === "submitting" ? "Sending…" : "Send enquiry"}
      </Button>

      <p className="text-muted-foreground text-xs">
        This is an enquiry, not a booking — we&apos;ll confirm everything with you on the phone.
      </p>
    </form>
  );
}
