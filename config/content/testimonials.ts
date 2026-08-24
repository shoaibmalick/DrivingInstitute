import { testimonialsSchema } from "../schema/content.schema";

/**
 * Curated testimonials — agency-authored copy, distinct from the DB-backed
 * `reviews` feature (which is off for this client).
 *
 * DELIBERATELY EMPTY, and this is the whole point of the file.
 *
 * The client confirmed MegaCity has no existing Google reviews and no prior
 * website to carry quotes over from. There is therefore nothing truthful to put
 * here, and a testimonial is the single easiest thing on a site to invent — a
 * plausible first name, a plausible sentence, five stars. It would also be a
 * false statement about a real customer who does not exist, which is a
 * different and worse category of wrong than a placeholder phone number.
 *
 * An empty array is a supported state: the testimonials block renders nothing
 * rather than breaking.
 *
 * To fill this in properly: collect real quotes with the student's permission,
 * or leave it empty and let the reviews feature gather them once the client is
 * ready to moderate. Do not write them here.
 */
export const testimonials = testimonialsSchema.parse([]);
