import { testimonialsSchema } from "../schema/content.schema";

export const testimonials = testimonialsSchema.parse([
  {
    authorName: "Sarah T.",
    quote:
      "By far the most comfortable dental visit I've had. The team explained everything and I never felt rushed.",
    rating: 5,
  },
  {
    authorName: "Marcus D.",
    quote: "Got in same-day for a chipped tooth and they took great care of me. Highly recommend.",
    rating: 5,
  },
  {
    authorName: "Priya N.",
    quote:
      "Clean, modern office and a genuinely friendly staff. My kids don't even mind going anymore.",
    rating: 4,
  },
]);
