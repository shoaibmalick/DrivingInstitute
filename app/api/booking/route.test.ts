import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { isFeatureEnabled } from "@/lib/features";
import { prisma } from "@/lib/prisma";

vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": `test-${Math.random()}` })),
}));

vi.mock("@/lib/features", () => ({
  isFeatureEnabled: vi.fn(() => true),
}));

// The route imports from the feature's barrel (features/booking), which also
// exports cancelBookingAction (unused here) — that pulls in @/auth ->
// next-auth, whose ESM output Vitest's resolver chokes on ("Cannot find
// module .../next/server"). Mock it out; this route doesn't call auth().
vi.mock("@/auth", () => ({
  auth: vi.fn(async () => null),
  signIn: vi.fn(),
  signOut: vi.fn(),
  handlers: {},
}));

import { POST } from "./route";

async function createSlot() {
  return prisma.availabilitySlot.create({
    data: {
      serviceSlug: "route-test-service",
      startsAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      endsAt: new Date(Date.now() + 25 * 60 * 60 * 1000),
      capacity: 1,
    },
  });
}

describe("POST /api/booking", () => {
  beforeEach(async () => {
    vi.mocked(isFeatureEnabled).mockReturnValue(true);
    await prisma.booking.deleteMany();
    await prisma.availabilitySlot.deleteMany();
  });

  afterAll(async () => {
    await prisma.booking.deleteMany();
    await prisma.availabilitySlot.deleteMany();
    await prisma.$disconnect();
  });

  it("returns 404 when the booking feature is disabled", async () => {
    vi.mocked(isFeatureEnabled).mockReturnValue(false);
    const response = await POST(
      new Request("http://localhost/api/booking", {
        method: "POST",
        body: JSON.stringify({ slotId: "x", customerName: "A", customerEmail: "a@example.com" }),
      }),
    );
    expect(response.status).toBe(404);
  });

  it("returns 400 for invalid input", async () => {
    const response = await POST(
      new Request("http://localhost/api/booking", {
        method: "POST",
        body: JSON.stringify({ slotId: "", customerName: "", customerEmail: "nope" }),
      }),
    );
    expect(response.status).toBe(400);
  });

  it("returns 404 for a nonexistent slot", async () => {
    const response = await POST(
      new Request("http://localhost/api/booking", {
        method: "POST",
        body: JSON.stringify({
          slotId: "does-not-exist",
          customerName: "Jane",
          customerEmail: "jane@example.com",
        }),
      }),
    );
    expect(response.status).toBe(404);
  });

  it("creates a booking and returns 201 for a valid available slot", async () => {
    const slot = await createSlot();
    const response = await POST(
      new Request("http://localhost/api/booking", {
        method: "POST",
        body: JSON.stringify({
          slotId: slot.id,
          customerName: "Jane",
          customerEmail: "jane@example.com",
        }),
      }),
    );
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.booking.status).toBe("CONFIRMED");
  });

  it("returns 409 when the slot is already full", async () => {
    const slot = await createSlot();
    await prisma.booking.create({
      data: { slotId: slot.id, customerName: "First", customerEmail: "first@example.com" },
    });

    const response = await POST(
      new Request("http://localhost/api/booking", {
        method: "POST",
        body: JSON.stringify({
          slotId: slot.id,
          customerName: "Second",
          customerEmail: "second@example.com",
        }),
      }),
    );
    expect(response.status).toBe(409);
  });
});
