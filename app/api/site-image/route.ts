import { NextResponse } from "next/server";

import { SITE_IMAGE_ID_PATTERN } from "@/lib/site-image-url";
import { siteImageService } from "@/server/services/siteImageService";

/**
 * Serves an uploaded hero image or logo, as `/api/site-image?id=<id>`.
 *
 * Public on purpose: these are the homepage's photographs and the site's
 * logo. Headers as for team photos — see app/api/team-photo/[id]/route.ts.
 * Immutable, because replacing an image uploads a new row with a new id
 * rather than changing this one.
 *
 * A static route with the id in the query string, not `[id]/route.ts`: see
 * `siteImageUrl` in lib/site-image-url.ts for why.
 */
export async function GET(request: Request) {
  const id = new URL(request.url).searchParams.get("id");
  if (!id || !SITE_IMAGE_ID_PATTERN.test(id)) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const image = await siteImageService.getImage(id);
  if (!image) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  return new NextResponse(new Uint8Array(image.data), {
    headers: {
      // Our own encoder's output type, never anything the uploader supplied.
      "Content-Type": image.contentType,
      "Content-Length": String(image.byteSize),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
      "Content-Disposition": "inline",
    },
  });
}
