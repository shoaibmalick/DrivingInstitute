import sharp, { type Metadata } from "sharp";

import type { SiteImageKind } from "@/generated/prisma/enums";
import { sniffImageType } from "@/lib/image-type";
import { prisma } from "@/lib/prisma";
import {
  HERO_SPEC,
  LOGO_SPEC,
  MAX_SITE_IMAGE_BYTES,
  siteImageIdFromUrl,
  siteImageUrl,
} from "@/lib/site-image-url";

/**
 * Uploaded hero images and logos.
 *
 * The same rules as teamPhotoService, plus one step it does not have: every
 * upload is decoded and re-encoded by sharp before it is stored. That is what
 * lets the size rules be checked against real pixels, scales a 6000px phone
 * photo down to something a homepage can afford, and strips EXIF — which on a
 * phone photo includes the GPS position it was taken at, often someone's
 * home.
 */

export class ImageTooLargeError extends Error {
  constructor() {
    super("That image is larger than 4 MB. Export it smaller and try again.");
    this.name = "ImageTooLargeError";
  }
}

export class UnsupportedImageError extends Error {
  constructor() {
    super("Use a JPEG, PNG or WebP image.");
    this.name = "UnsupportedImageError";
  }
}

export class ImageTooSmallError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ImageTooSmallError";
  }
}

/** Formats sharp is asked to decode. GIF and AVIF are sniffable but not offered. */
const ACCEPTED = new Set(["image/jpeg", "image/png", "image/webp"]);

/**
 * Refuses a decompression bomb before sharp allocates for it: a small file can
 * declare enormous dimensions. 50 megapixels is above any phone camera.
 */
const MAX_INPUT_PIXELS = 50_000_000;

/** Width and height as displayed, after the EXIF orientation is applied. */
function orientedSize(meta: Metadata): { width: number; height: number } {
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  // Orientations 5 to 8 are the rotated-by-90 ones: a portrait phone photo is
  // stored landscape with a flag saying "turn me".
  return (meta.orientation ?? 1) >= 5 ? { width: height, height: width } : { width, height };
}

function checkSize(kind: SiteImageKind, width: number, height: number) {
  const actual = `This image is ${width} × ${height} px.`;

  if (kind === "HERO") {
    const { minimum } = HERO_SPEC;
    if (width <= height) {
      throw new ImageTooSmallError(
        `${actual} Hero images must be landscape (wider than tall), ideally ${HERO_SPEC.recommended.width} × ${HERO_SPEC.recommended.height} px.`,
      );
    }
    if (width < minimum.width || height < minimum.height) {
      throw new ImageTooSmallError(
        `${actual} Hero images need to be at least ${minimum.width} × ${minimum.height} px.`,
      );
    }
    return;
  }

  const { minimum } = LOGO_SPEC;
  if (width < minimum.width || height < minimum.height) {
    throw new ImageTooSmallError(
      `${actual} The logo needs to be at least ${minimum.width} × ${minimum.height} px.`,
    );
  }
}

/** Decode, check, normalise and re-encode. Throws one of the errors above. */
async function processUpload(kind: SiteImageKind, bytes: Uint8Array) {
  if (bytes.byteLength > MAX_SITE_IMAGE_BYTES) throw new ImageTooLargeError();

  const type = sniffImageType(bytes);
  if (!type || !ACCEPTED.has(type.contentType)) throw new UnsupportedImageError();

  const input = Buffer.from(bytes);
  let meta: Metadata;
  try {
    meta = await sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).metadata();
  } catch {
    // Right magic bytes, unreadable body: truncated, corrupt, or over the
    // pixel limit. All three are "use a different file" to the person uploading.
    throw new UnsupportedImageError();
  }

  const size = orientedSize(meta);
  checkSize(kind, size.width, size.height);

  // `rotate()` with no angle applies the EXIF orientation. sharp drops all
  // metadata on output unless asked to keep it, which is what removes EXIF.
  const pipeline = sharp(input, { limitInputPixels: MAX_INPUT_PIXELS }).rotate();

  const { data, info } =
    kind === "HERO"
      ? await pipeline
          .resize({ width: HERO_SPEC.maxWidth, withoutEnlargement: true })
          .jpeg({ quality: 82, mozjpeg: true })
          .toBuffer({ resolveWithObject: true })
      : await pipeline
          // PNG, so a transparent logo stays transparent on the white tile.
          .resize({
            width: LOGO_SPEC.maxWidth,
            height: LOGO_SPEC.maxWidth,
            fit: "inside",
            withoutEnlargement: true,
          })
          .png({ compressionLevel: 9 })
          .toBuffer({ resolveWithObject: true });

  return {
    data,
    contentType: kind === "HERO" ? "image/jpeg" : "image/png",
    width: info.width,
    height: info.height,
  };
}

async function createImage(kind: SiteImageKind, bytes: Uint8Array) {
  const image = await processUpload(kind, bytes);

  const row = await prisma.siteImage.create({
    data: {
      kind,
      contentType: image.contentType,
      data: image.data,
      byteSize: image.data.byteLength,
      width: image.width,
      height: image.height,
    },
    select: { id: true },
  });

  return { id: row.id, url: siteImageUrl(row.id), width: image.width, height: image.height };
}

async function getImage(id: string) {
  return prisma.siteImage.findUnique({
    where: { id },
    select: { contentType: true, data: true, byteSize: true },
  });
}

/**
 * Removes uploads nothing points at any more.
 *
 * `referenced` is every path the saved media row uses. An hour's grace, as for
 * team photos, so an upload sitting in the admin's unsaved draft is not swept
 * from under them.
 */
async function deleteUnreferencedImages(referenced: string[]): Promise<number> {
  const keep = referenced
    .map((src) => siteImageIdFromUrl(src))
    .filter((id): id is string => id !== null);

  const { count } = await prisma.siteImage.deleteMany({
    where: {
      id: { notIn: keep.length > 0 ? keep : ["__none__"] },
      createdAt: { lt: new Date(Date.now() - 60 * 60 * 1000) },
    },
  });
  return count;
}

export const siteImageService = { createImage, getImage, deleteUnreferencedImages };
