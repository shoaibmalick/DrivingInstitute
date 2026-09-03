import { testimonialsSchema } from "../schema/content.schema";

/**
 * Curated testimonials — agency-authored copy, distinct from the DB-backed
 * `reviews` feature (which is off for this client).
 *
 * DELIBERATELY EMPTY, and this is the whole point of the file.
 *
 * Northline has no reviews, because Northline does not exist — and a real
 * client at launch is usually in the same position for a less interesting
 * reason. Either way there is nothing truthful to put here, and a testimonial
 * is the single easiest thing on a site to invent: a plausible first name, a
 * plausible sentence, five stars.
 *
 * That is a worse category of wrong than a placeholder phone number. A
 * fictional address misdirects nobody; a fabricated quote puts words in a
 * customer's mouth and is read as evidence.
 *
 * An empty array is a supported state: the testimonials block renders nothing
 * rather than breaking.
 *
 * To fill this in properly: collect real quotes with the student's permission,
 * or leave it empty and let the reviews feature gather them once the client is
 * ready to moderate. Do not write them here.
 */
export const testimonials = testimonialsSchema.parse([]);
