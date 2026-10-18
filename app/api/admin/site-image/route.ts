import { NextResponse } from "next/server";

import { requireAdmin, UnauthorizedError } from "@/lib/auth-guards";
import { MAX_SITE_IMAGE_BYTES } from "@/lib/site-image-url";
import {
  ImageTooLargeError,
  ImageTooSmallError,
  siteImageService,
  UnsupportedImageError,
} from "@/server/services/siteImageService";

/**
 * Hero image and logo upload. Admin only.
 *
 * The same shape as the team-photo upload route, and for the same reasons not
 * routed through `guardPublicPost`: this is multipart, not JSON, and it is
 * protected by an admin check rather than a rate limit. `requireAdmin` runs
 * before anything is read, so an anonymous caller cannot make the server
 * buffer four megabytes.
 *
 * The upload only stores the image. It goes live when the admin saves the
 * list at /dashboard/media, which is what lets them upload, look, and change
 * their mind.
 */
export async function POST(request: Request) {
  try {
    await requireAdmin();
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Not authorised." }, { status: 401 });
    }
    throw error;
  }

  const declared = Number(request.headers.get("content-length") ?? "");
  // A little headroom over the file cap for the multipart envelope itself.
  if (Number.isFinite(declared) && declared > MAX_SITE_IMAGE_BYTES + 64 * 1024) {
    return NextResponse.json({ error: new ImageTooLargeError().message }, { status: 413 });
  }

  const form = await request.formData().catch(() => null);
  const file = form?.get("file");
  const kind = form?.get("kind");

  if (kind !== "HERO" && kind !== "LOGO") {
    return NextResponse.json(
      { error: "Say whether this is a hero image or a logo." },
      { status: 400 },
    );
  }
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file was uploaded." }, { status: 400 });
  }

  // Checked again from the real bytes: Content-Length is a claim.
  const bytes = new Uint8Array(await file.arrayBuffer());

  try {
    const image = await siteImageService.createImage(kind, bytes);
    return NextResponse.json(image, { status: 201 });
  } catch (error) {
    if (error instanceof ImageTooLargeError) {
      return NextResponse.json({ error: error.message }, { status: 413 });
    }
    if (error instanceof UnsupportedImageError) {
      return NextResponse.json({ error: error.message }, { status: 415 });
    }
    if (error instanceof ImageTooSmallError) {
      return NextResponse.json({ error: error.message }, { status: 422 });
    }
    throw error;
  }
}
