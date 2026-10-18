import sharp from "sharp";
import { afterAll, beforeEach, describe, expect, it } from "vitest";

import { prisma } from "@/lib/prisma";

import {
  ImageTooLargeError,
  ImageTooSmallError,
  siteImageService,
  UnsupportedImageError,
} from "./siteImageService";

/** A solid-colour image of the given size, generated rather than checked in. */
async function image(
  width: number,
  height: number,
  format: "jpeg" | "png" = "jpeg",
  withExif = false,
) {
  let pipeline = sharp({
    create: { width, height, channels: 3, background: { r: 10, g: 102, b: 186 } },
  });
  if (withExif) {
    // What a phone writes: here, a camera make and the GPS-bearing IFD0 block.
    pipeline = pipeline.withExif({ IFD0: { Make: "TestPhone", Copyright: "secret-location" } });
  }
  const buffer = await (format === "jpeg" ? pipeline.jpeg() : pipeline.png()).toBuffer();
  return new Uint8Array(buffer);
}

describe("siteImageService", () => {
  beforeEach(async () => {
    await prisma.siteImage.deleteMany();
  });

  afterAll(async () => {
    await prisma.siteImage.deleteMany();
    await prisma.$disconnect();
  });

  it("stores a hero image at the recommended size and serves our own content type", async () => {
    const created = await siteImageService.createImage("HERO", await image(2400, 1350));

    expect(created.url).toBe(`/api/site-image?id=${created.id}`);
    expect(created).toMatchObject({ width: 2400, height: 1350 });
    const stored = await siteImageService.getImage(created.id);
    expect(stored?.contentType).toBe("image/jpeg");
  });

  it("scales a larger hero image down to 2400px wide", async () => {
    const created = await siteImageService.createImage("HERO", await image(3200, 1800));
    expect(created).toMatchObject({ width: 2400, height: 1350 });
  });

  it("accepts a hero image the size of the site's original photos", async () => {
    const created = await siteImageService.createImage("HERO", await image(1376, 768));
    expect(created).toMatchObject({ width: 1376, height: 768 });
  });

  it("refuses a hero image below the minimum, naming both sizes", async () => {
    const attempt = siteImageService.createImage("HERO", await image(1200, 675));
    await expect(attempt).rejects.toBeInstanceOf(ImageTooSmallError);
    await expect(attempt).rejects.toThrow(/1200 × 675.*1280 × 720/);
  });

  it("refuses a portrait hero image even when it is large", async () => {
    await expect(siteImageService.createImage("HERO", await image(1800, 2400))).rejects.toThrow(
      /landscape/,
    );
  });

  it("stores a logo as PNG, scaled down to 512px", async () => {
    const created = await siteImageService.createImage("LOGO", await image(1024, 1024, "png"));
    expect(created).toMatchObject({ width: 512, height: 512 });
    expect((await siteImageService.getImage(created.id))?.contentType).toBe("image/png");
  });

  it("refuses a logo below 256px", async () => {
    await expect(
      siteImageService.createImage("LOGO", await image(200, 200, "png")),
    ).rejects.toBeInstanceOf(ImageTooSmallError);
  });

  it("strips EXIF, which on a phone photo includes where it was taken", async () => {
    const upload = await image(1600, 900, "jpeg", true);
    // Guard against a vacuous pass: the fixture must carry EXIF to begin with.
    expect((await sharp(Buffer.from(upload)).metadata()).exif).toBeDefined();

    const created = await siteImageService.createImage("HERO", upload);
    const stored = await siteImageService.getImage(created.id);

    const meta = await sharp(Buffer.from(stored!.data)).metadata();
    expect(meta.exif).toBeUndefined();
  });

  it("refuses SVG and other non-images by their bytes, whatever they claim to be", async () => {
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script/></svg>');
    await expect(siteImageService.createImage("LOGO", svg)).rejects.toBeInstanceOf(
      UnsupportedImageError,
    );
  });

  it("refuses a file with an image header and a corrupt body", async () => {
    const corrupt = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0]);
    await expect(siteImageService.createImage("HERO", corrupt)).rejects.toBeInstanceOf(
      UnsupportedImageError,
    );
  });

  it("refuses anything over 4 MB before decoding it", async () => {
    const huge = new Uint8Array(4 * 1024 * 1024 + 1);
    await expect(siteImageService.createImage("HERO", huge)).rejects.toBeInstanceOf(
      ImageTooLargeError,
    );
  });

  it("sweeps unreferenced uploads only after the grace period", async () => {
    const kept = await siteImageService.createImage("HERO", await image(1600, 900));
    const hidden = await siteImageService.createImage("HERO", await image(1600, 900));
    const orphan = await siteImageService.createImage("HERO", await image(1600, 900));
    const fresh = await siteImageService.createImage("HERO", await image(1600, 900));

    // Age two of them past the hour; `fresh` is still inside its grace period.
    const old = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await prisma.siteImage.updateMany({
      where: { id: { in: [kept.id, hidden.id, orphan.id] } },
      data: { createdAt: old },
    });

    // The save action passes shown and hidden images alike: hiding must not delete.
    await siteImageService.deleteUnreferencedImages([kept.url, hidden.url]);

    const remaining = (await prisma.siteImage.findMany({ select: { id: true } })).map((r) => r.id);
    expect(remaining.sort()).toEqual([kept.id, hidden.id, fresh.id].sort());
  });
});
