import { describe, expect, it } from "vitest";

import { DEFAULT_HERO_IMAGES, DEFAULT_LOGO, siteMediaSchema } from "./site-media.schema";

const uploaded = (n: number) => `/api/site-image?id=img${n}`;

describe("siteMediaSchema", () => {
  it("accepts up to six images, uploaded or original, and a logo", () => {
    const heroImages = [...[1, 2, 3, 4, 5].map(uploaded), DEFAULT_HERO_IMAGES[0]!];
    expect(siteMediaSchema.safeParse({ heroImages, logo: DEFAULT_LOGO }).success).toBe(true);
  });

  it("accepts no hero images and no logo", () => {
    expect(siteMediaSchema.safeParse({ heroImages: [], logo: null }).success).toBe(true);
  });

  it("refuses a seventh hero image", () => {
    const result = siteMediaSchema.safeParse({
      heroImages: [1, 2, 3, 4, 5, 6, 7].map(uploaded),
      logo: null,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/at most 6/);
  });

  it("refuses the same image twice", () => {
    expect(
      siteMediaSchema.safeParse({ heroImages: [uploaded(1), uploaded(1)], logo: null }).success,
    ).toBe(false);
  });

  it("keeps up to six hidden images on top of six shown ones", () => {
    const result = siteMediaSchema.safeParse({
      heroImages: [1, 2, 3, 4, 5, 6].map(uploaded),
      hiddenHeroImages: [7, 8, 9, 10, 11, 12].map(uploaded),
      logo: null,
    });
    expect(result.success).toBe(true);
  });

  it("refuses a seventh hidden image", () => {
    const result = siteMediaSchema.safeParse({
      heroImages: [],
      hiddenHeroImages: [1, 2, 3, 4, 5, 6, 7].map(uploaded),
      logo: null,
    });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toMatch(/at most 6 hidden/);
  });

  it("refuses an image that is both shown and hidden", () => {
    const result = siteMediaSchema.safeParse({
      heroImages: [uploaded(1)],
      hiddenHeroImages: [uploaded(1)],
      logo: null,
    });
    expect(result.success).toBe(false);
  });

  it("reads a row saved before hiding existed as having nothing hidden", () => {
    const result = siteMediaSchema.safeParse({ heroImages: [uploaded(1)], logo: null });
    expect(result.data?.hiddenHeroImages).toEqual([]);
  });

  it.each([
    "https://example.com/photo.jpg",
    "//example.com/photo.jpg",
    "/images/hero/../../secret.jpg",
    "/api/site-image?id=../team-photo/x",
    "/api/site-image/abc123",
    "/api/site-image?id=abc&x=1",
    "javascript:alert(1)",
  ])("refuses a source the site did not upload or ship: %s", (src) => {
    expect(siteMediaSchema.safeParse({ heroImages: [src], logo: null }).success).toBe(false);
    expect(siteMediaSchema.safeParse({ heroImages: [], logo: src }).success).toBe(false);
  });
});
