/**
 * Where an uploaded hero image or logo is served from, and the size rules each
 * kind is held to.
 *
 * Its own module with no imports, for the same reason as ./team-photo-url.ts:
 * the route that serves the bytes, the service that stores them and the Zod
 * schema behind the dashboard form all need these, and the schema is reachable
 * from a client component, so nothing here may pull Prisma or sharp into the
 * browser bundle.
 */

export const SITE_IMAGE_BASE = "/api/site-image";

/**
 * The public path for a stored image.
 *
 * The id travels as a query string rather than a path segment
 * (`/api/site-image/<id>`). A dynamic segment makes the dev server start a
 * helper process the first time the route is built, and on a machine short of
 * memory that process crashes, so every uploaded image failed to load locally
 * while the code itself was fine. A static route has no such step.
 */
export function siteImageUrl(id: string): string {
  return `${SITE_IMAGE_BASE}?id=${id}`;
}

/** The id class, shared by the URL pattern and the serving route. */
export const SITE_IMAGE_ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Recognises a served-image path. Anchored, with a narrow id class, because the
 * value comes back from a form and is rendered into an `src`.
 */
export const SITE_IMAGE_URL_PATTERN = /^\/api\/site-image\?id=[A-Za-z0-9_-]{1,64}$/;

/** The stored id from a served-image path, or null if it is not one. */
export function siteImageIdFromUrl(url: string | null | undefined): string | null {
  if (!url || !SITE_IMAGE_URL_PATTERN.test(url)) return null;
  return url.slice(`${SITE_IMAGE_BASE}?id=`.length);
}

/**
 * Whether `next/image` should skip optimisation for this src.
 *
 * Uploaded images are already resized and re-encoded by sharp when stored, and
 * Next 16 refuses a local src with a query string unless it is allow-listed in
 * `images.localPatterns`, so they are rendered as they are.
 */
export function isUploadedSiteImage(src: string): boolean {
  return SITE_IMAGE_URL_PATTERN.test(src);
}

/** The most hero images the slideshow shows at once. */
export const MAX_HERO_IMAGES = 6;

/** The most hero images kept hidden: stored, not shown, ready to show again. */
export const MAX_HIDDEN_HERO_IMAGES = 6;

/**
 * Size rules, shown to the admin and enforced on upload from the decoded
 * pixels, never from anything the browser reports.
 *
 * Hero: the slideshow spans the full width at about 70% of the screen height,
 * so a 16:9 frame crops least. Images are stored at most `maxWidth` wide;
 * anything larger is scaled down, which costs nothing visible and keeps the
 * homepage's LCP image small. The minimum is 720p: the site's original photos
 * are 1376 × 768 and look fine, so the floor sits just below them rather than
 * refusing the photos the site launched with.
 *
 * Logo: shown at 44px in the header and 56px in the footer, inside a white
 * square tile. 512px is several times the largest display size at 3x pixel
 * density, which is all a sharp edge needs.
 */
export const HERO_SPEC = {
  recommended: { width: 2400, height: 1350 },
  minimum: { width: 1280, height: 720 },
  maxWidth: 2400,
} as const;

export const LOGO_SPEC = {
  recommended: { width: 512, height: 512 },
  minimum: { width: 256, height: 256 },
  maxWidth: 512,
} as const;

/** 4 MB: comfortably under Vercel's 4.5 MB request-body limit. */
export const MAX_SITE_IMAGE_BYTES = 4 * 1024 * 1024;
