import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";

// Route handlers call next/headers::headers(), which needs Next's
// request-scoped async context — unavailable when calling the handler
// directly in a test. Mock it with a unique simulated IP per call so
// unrelated tests never collide in the shared in-memory rate limiter.
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers({ "x-forwarded-for": `test-${Math.random()}` })),
}));

// The route imports from the feature's barrel (features/leads), which also
// exports markLeadHandledAction (unused here) — that pulls in @/auth ->
// next-auth, whose ESM output Vitest's resolver chokes on ("Cannot find
// module .../next/server"). Mock it out; this route doesn't call auth().
vi.mock("@/auth", () => ({
  auth: vi.fn(async () => null),
  signIn: vi.fn(),
  signOut: vi.fn(),
  handlers: {},
}));

import { POST } from "./route";

describe("POST /api/leads", () => {
  beforeEach(async () => {
    await prisma.lead.deleteMany();
  });

  afterAll(async () => {
    await prisma.lead.deleteMany();
    await prisma.$disconnect();
  });

  it("returns 400 for invalid input", async () => {
    const response = await POST(
      new Request("http://localhost/api/leads", {
        method: "POST",
        body: JSON.stringify({ name: "", email: "not-an-email", message: "" }),
      }),
    );
    expect(response.status).toBe(400);
  });

  it("creates a lead and returns 201 for valid input", async () => {
    const response = await POST(
      new Request("http://localhost/api/leads", {
        method: "POST",
        body: JSON.stringify({
          name: "Jane",
          email: "jane@example.com",
          message: "Do you take walk-ins?",
        }),
      }),
    );
    expect(response.status).toBe(201);
    const body = await response.json();
    expect(body.lead.status).toBe("NEW");
  });

  it("returns 429 once the per-IP rate limit is exceeded", async () => {
    vi.mocked(headers).mockResolvedValue(new Headers({ "x-forwarded-for": "rate-limit-test-ip" }));

    const makeRequest = () =>
      POST(
        new Request("http://localhost/api/leads", {
          method: "POST",
          body: JSON.stringify({ name: "X", email: "x@example.com", message: "hi" }),
        }),
      );

    for (let i = 0; i < 5; i++) {
      const response = await makeRequest();
      expect(response.status).toBe(201);
    }

    const sixth = await makeRequest();
    expect(sixth.status).toBe(429);
  });
});
