import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";

import { DEFAULT_MEDIA, getSiteMediaState } from "@/features/site-media";
import { prisma } from "@/lib/prisma";

import { siteMediaService } from "./siteMediaService";

// The feature barrel re-exports its admin Server Actions, which import @/auth
// and so next-auth, whose extension-less "next/server" import Vitest cannot
// resolve. Nothing here calls auth(); see the mocking note in CLAUDE.md.
vi.mock("@/auth", () => ({ auth: vi.fn(async () => null) }));

const UPLOADED = "/api/site-image?id=abc123";

describe("siteMediaService", () => {
  beforeEach(async () => {
    await prisma.siteMedia.deleteMany();
  });

  afterAll(async () => {
    await prisma.siteMedia.deleteMany();
    await prisma.$disconnect();
  });

  it("has no row until the first save, which means the configured images", async () => {
    expect(await siteMediaService.get()).toBeNull();
    expect(await getSiteMediaState()).toEqual({ ...DEFAULT_MEDIA, customised: false });
  });

  it("round-trips a hero list in order, and a removed logo as null", async () => {
    const heroImages = [UPLOADED, DEFAULT_MEDIA.heroImages[0]!];
    await siteMediaService.save({ heroImages, hiddenHeroImages: [], logo: null });

    const state = await getSiteMediaState();
    expect(state).toEqual({ heroImages, hiddenHeroImages: [], logo: null, customised: true });
  });

  it("keeps hidden images apart from the ones shown", async () => {
    // Northline ships one configured image, so hide that one.
    const hidden = DEFAULT_MEDIA.heroImages[0]!;
    await siteMediaService.save({
      heroImages: [UPLOADED],
      hiddenHeroImages: [hidden],
      logo: null,
    });

    const state = await getSiteMediaState();
    expect(state.heroImages).toEqual([UPLOADED]);
    expect(state.hiddenHeroImages).toEqual([hidden]);
  });

  it("survives two first saves landing together", async () => {
    await Promise.all([
      siteMediaService.save({ heroImages: [UPLOADED], hiddenHeroImages: [], logo: null }),
      siteMediaService.save({ heroImages: [UPLOADED], hiddenHeroImages: [], logo: null }),
    ]);
    expect(await prisma.siteMedia.count()).toBe(1);
  });

  it("reset deletes the row, and resetting twice is harmless", async () => {
    await siteMediaService.save({ heroImages: [], hiddenHeroImages: [], logo: null });
    await siteMediaService.reset();
    await siteMediaService.reset();
    expect((await getSiteMediaState()).customised).toBe(false);
  });

  it("falls back to config when the stored list no longer validates", async () => {
    // A remote URL would make next/image throw and take the homepage down.
    await siteMediaService.save({
      heroImages: ["https://example.com/x.jpg"],
      hiddenHeroImages: [],
      logo: null,
    });
    expect(await getSiteMediaState()).toEqual({ ...DEFAULT_MEDIA, customised: false });
  });
});
