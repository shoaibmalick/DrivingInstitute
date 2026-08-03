import { describe, expect, it } from "vitest";
import { createBookingSchema } from "./booking.schema";

describe("createBookingSchema", () => {
  const base = {
    slotId: "slot_123",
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
});
