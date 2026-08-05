import { describe, expect, it } from "vitest";
import { createBookingSchema } from "./booking.schema";

describe("createBookingSchema", () => {
  const base = {
    slotId: "slot_123",
    serviceSlug: "checkup",
    customerName: "Jane Doe",
    customerEmail: "jane@example.com",
  };

  it("accepts valid input without a phone", () => {
    expect(createBookingSchema.safeParse(base).success).toBe(true);
  });

  it("accepts valid input with a phone", () => {
    expect(createBookingSchema.safeParse({ ...base, customerPhone: "555-0100" }).success).toBe(
      true,
    );
  });

  it("rejects an invalid email", () => {
    expect(createBookingSchema.safeParse({ ...base, customerEmail: "not-an-email" }).success).toBe(
      false,
    );
  });

  it("rejects an empty slotId", () => {
    expect(createBookingSchema.safeParse({ ...base, slotId: "" }).success).toBe(false);
  });

  it("rejects an empty customerName", () => {
    expect(createBookingSchema.safeParse({ ...base, customerName: "" }).success).toBe(false);
  });

  // The service is the customer's choice now that a slot is a unit of the
  // business's time rather than of one service, so it must be supplied.
  it("rejects a missing serviceSlug", () => {
    const { serviceSlug: _omitted, ...withoutService } = base;
    expect(createBookingSchema.safeParse(withoutService).success).toBe(false);
  });

  it("rejects an empty serviceSlug", () => {
    expect(createBookingSchema.safeParse({ ...base, serviceSlug: "" }).success).toBe(false);
  });
});
