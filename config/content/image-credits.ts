import { imageCreditsSchema } from "../schema/content.schema";

/**
 * Attribution for images this site displays. Rendered at /credits and linked
 * from the footer.
 *
 * Empty in the template because the starter kit ships no photography. Fill it
 * per client, and only with images that are **actually displayed** — a file
 * sitting unused in /public creates no obligation, and listing it buries the
 * entries that carry a real one.
 *
 * Why this exists at all: a CC BY or CC BY-SA licence requires the credit be
 * visible to visitors. A note in the repo does not satisfy that, and neither
 * does a markdown file in /public — served over HTTP it arrives as
 * text/markdown, which browsers download rather than display.
 *
 * While this list is empty, /credits returns 404 and the footer link is not
 * rendered, so an empty page is never shown. Both appear as soon as the first
 * entry is added.
 *
 * Keep it in step with whatever renders images (config/content/team.ts, and
 * any gallery a client adds): an image added there belongs here too.
 */
export const imageCredits = imageCreditsSchema.parse([]);
