import { describe, expect, it } from "vitest";

import { createEnrolmentEnquirySchema } from "./enrolment-enquiry.schema";

const valid = {
  name: "Jane Doe",
  email: "jane@example.com",
  phone: "(416)-555-0148",
  packageTier: "GOLD" as const,
};

/**
 * A date `daysAhead` from today, in the shape a date input sends.
 *
 * Counted from today **in Toronto**, not in UTC, and that is not fussiness. The
 * schema compares against the Toronto date deliberately, so a helper doing UTC
 * arithmetic disagrees with it for the five hours each evening when Toronto is
 * still on the previous day — which made "refuses a start date in the past"
 * pass by day and fail after 8pm. A test that only fails in the evening is
 * worse than no test.
 */
function soon(daysAhead: number): string {
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Toronto",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());

  const [year, month, day] = today.split("-").map(Number);
  const base = new Date(Date.UTC(year, month - 1, day));
  base.setUTCDate(base.getUTCDate() + daysAhead);
  return base.toISOString().slice(0, 10);
}

describe("createEnrolmentEnquirySchema", () => {
  it("accepts a package enquiry with no start date", () => {
    // The common case, and the reason the field is optional at all: most people
    // enquiring have not decided when they want to begin.
    const result = createEnrolmentEnquirySchema.safeParse(valid);
    expect(result.success).toBe(true);
  });

  it("accepts an hourly-lesson enquiry", () => {
    const result = createEnrolmentEnquirySchema.safeParse({
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
      serviceSlug: "g2-lesson",
    });
    expect(result.success).toBe(true);
  });

  it("normalises the email", () => {
    const result = createEnrolmentEnquirySchema.parse({ ...valid, email: "  Jane@Example.COM  " });
    expect(result.email).toBe("jane@example.com");
  });

  it("refuses an enquiry that names neither a package nor a lesson", () => {
    // Staff would have nothing to call about.
    const result = createEnrolmentEnquirySchema.safeParse({
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
    });
    expect(result.success).toBe(false);
  });

  it("refuses an enquiry naming both a package and a lesson", () => {
    // They are different products. Accepting both leaves staff guessing and the
    // dashboard displaying a contradiction.
    const result = createEnrolmentEnquirySchema.safeParse({
      ...valid,
      serviceSlug: "g2-lesson",
    });
    expect(result.success).toBe(false);
  });

  it("refuses a lesson slug that is not in config", () => {
    // The form is a convenience; anything can POST. A renamed or withdrawn
    // service must not remain enquirable.
    const result = createEnrolmentEnquirySchema.safeParse({
      name: valid.name,
      email: valid.email,
      phone: valid.phone,
      serviceSlug: "hovercraft-lesson",
    });
    expect(result.success).toBe(false);
  });

  it("requires a phone number", () => {
    // Everything about this flow assumes a call back — the start date and the
    // pickup price are both settled on the phone.
    const result = createEnrolmentEnquirySchema.safeParse({ ...valid, phone: "" });
    expect(result.success).toBe(false);
  });

  it("accepts a start date inside the one-year horizon", () => {
    const result = createEnrolmentEnquirySchema.safeParse({
      ...valid,
      preferredStartDate: soon(30),
    });
    expect(result.success).toBe(true);
  });

  it("refuses a start date in the past", () => {
    const result = createEnrolmentEnquirySchema.safeParse({
      ...valid,
      preferredStartDate: soon(-1),
    });
    expect(result.success).toBe(false);
  });

  it("refuses a start date beyond the one-year horizon", () => {
    // Which is also the Ministry's completion window: a course started later
    // than this could not be finished in time.
    const result = createEnrolmentEnquirySchema.safeParse({
      ...valid,
      preferredStartDate: soon(400),
    });
    expect(result.success).toBe(false);
  });

  it("treats an empty start date as absent rather than invalid", () => {
    // An untouched date input submits "". That is somebody declining to pick a
    // date, not somebody picking a malformed one.
    const result = createEnrolmentEnquirySchema.safeParse({ ...valid, preferredStartDate: "" });
    expect(result.success).toBe(true);
  });

  it("rejects unknown fields", () => {
    // .strict(), so a caller cannot smuggle a column past the service.
    const result = createEnrolmentEnquirySchema.safeParse({ ...valid, status: "ENROLLED" });
    expect(result.success).toBe(false);
  });
});
