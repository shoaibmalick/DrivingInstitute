import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { prisma } from "@/lib/prisma";

// requireAdmin reads the session through @/auth. Mocking it also keeps the
// real next-auth out of the module graph (see the mocking note in CLAUDE.md);
// here the return value matters too, because the route's first act is the
// admin check.
const session = vi.hoisted(() => ({ role: "admin" as string | null }));
vi.mock("@/auth", () => ({
  auth: vi.fn(async () => (session.role ? { user: { role: session.role } } : null)),
}));

import { POST } from "./route";

async function jpeg(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: "#0A66BA" } })
    .jpeg()
    .toBuffer();
}

function request(kind: string | null, file: Blob | null) {
  const body = new FormData();
  if (kind) body.append("kind", kind);
  if (file) body.append("file", file, "photo.jpg");
  return new Request("http://localhost/api/admin/site-image", { method: "POST", body });
}

describe("POST /api/admin/site-image", () => {
  beforeEach(async () => {
    session.role = "admin";
    await prisma.siteImage.deleteMany();
  });

  afterAll(async () => {
    await prisma.siteImage.deleteMany();
    await prisma.$disconnect();
  });

  it("refuses anyone who is not an admin, including a signed-in customer", async () => {
    session.role = null;
    expect((await POST(request("HERO", new Blob([await jpeg(1600, 900)])))).status).toBe(401);

    session.role = "customer";
    expect((await POST(request("HERO", new Blob([await jpeg(1600, 900)])))).status).toBe(401);
    expect(await prisma.siteImage.count()).toBe(0);
  });

  it("stores a valid hero image and returns where it is served", async () => {
    const response = await POST(request("HERO", new Blob([await jpeg(1600, 900)])));
    expect(response.status).toBe(201);
    const json = (await response.json()) as { url: string; width: number; height: number };
    expect(json).toMatchObject({ width: 1600, height: 900 });
    expect(json.url).toMatch(/^\/api\/site-image\?id=[A-Za-z0-9_-]+$/);
  });

  it("explains a too-small image with 422", async () => {
    const response = await POST(request("HERO", new Blob([await jpeg(800, 450)])));
    expect(response.status).toBe(422);
    expect(((await response.json()) as { error: string }).error).toMatch(/800 × 450/);
  });

  it("refuses a non-image with 415", async () => {
    const response = await POST(request("LOGO", new Blob(["<svg></svg>"])));
    expect(response.status).toBe(415);
  });

  it("refuses an oversized body with 413", async () => {
    const response = await POST(request("HERO", new Blob([new Uint8Array(4 * 1024 * 1024 + 1)])));
    expect(response.status).toBe(413);
  });

  it("refuses a missing or unknown kind with 400", async () => {
    expect((await POST(request(null, new Blob([await jpeg(1600, 900)])))).status).toBe(400);
    expect((await POST(request("BANNER", new Blob([await jpeg(1600, 900)])))).status).toBe(400);
  });
});
