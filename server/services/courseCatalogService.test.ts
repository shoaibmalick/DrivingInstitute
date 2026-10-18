import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_CATALOG, getCourseCatalogState } from "@/features/course-catalog";
import { prisma } from "@/lib/prisma";

import { courseCatalogService } from "./courseCatalogService";

// The feature barrel re-exports its admin Server Actions, which import @/auth
// and so next-auth, whose extension-less "next/server" import Vitest cannot
// resolve. Nothing here calls auth(); see the mocking note in CLAUDE.md.
vi.mock("@/auth", () => ({ auth: vi.fn(async () => null) }));

/** A catalogue that differs from config in one visible place. */
function editedCatalog() {
  return {
    ...DEFAULT_CATALOG,
    tiers: DEFAULT_CATALOG.tiers.map((tier) =>
      tier.tier === "GOLD" ? { ...tier, price: "$720" } : tier,
    ),
  };
}

describe("courseCatalogService", () => {
  beforeEach(async () => {
    await prisma.courseCatalog.deleteMany();
  });

  afterAll(async () => {
    await prisma.courseCatalog.deleteMany();
    await prisma.$disconnect();
  });

  it("has no row until the first save, which means config is shown", async () => {
    expect(await courseCatalogService.get()).toBeNull();

    const state = await getCourseCatalogState();
    expect(state.customised).toBe(false);
    expect(state.catalog).toEqual(DEFAULT_CATALOG);
  });

  it("round-trips a saved catalogue", async () => {
    await courseCatalogService.save(editedCatalog());

    const state = await getCourseCatalogState();
    expect(state.customised).toBe(true);
    expect(state.catalog.tiers.find((tier) => tier.tier === "GOLD")?.price).toBe("$720");
  });

  it("survives two first saves landing together", async () => {
    // The singleton race from CLAUDE.md: both find no row, both insert.
    await Promise.all([
      courseCatalogService.save(editedCatalog()),
      courseCatalogService.save(editedCatalog()),
    ]);

    expect(await prisma.courseCatalog.count()).toBe(1);
  });

  it("reset deletes the row, and resetting twice is harmless", async () => {
    await courseCatalogService.save(editedCatalog());
    await courseCatalogService.reset();
    await courseCatalogService.reset();

    expect(await courseCatalogService.get()).toBeNull();
    expect((await getCourseCatalogState()).customised).toBe(false);
  });

  it("falls back to config when the stored catalogue no longer parses", async () => {
    await courseCatalogService.save({ tiers: "not a list" });

    const state = await getCourseCatalogState();
    expect(state.customised).toBe(false);
    expect(state.catalog).toEqual(DEFAULT_CATALOG);
  });
});
