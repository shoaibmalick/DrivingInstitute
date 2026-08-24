import { servicesSchema } from "../schema/content.schema";

/**
 * MegaCity's hourly lesson types.
 *
 * WHAT IS AND IS NOT HERE. This file holds the things sold by the hour. The
 * BDE course is not one of them — it is a forty-hour program sold in three
 * tiers, and it lives in ./packages.ts. Forcing it in here would mean giving it
 * a `durationMinutes`, and there is no honest number: 2400 is arithmetically
 * true and tells a visitor nothing.
 *
 * `durationMinutes` is 60 throughout because the client's own copy sells these
 * "as hourly lessons". Two-hour lessons are commonly taken as two units rather
 * than a separate product.
 *
 * NO PRICES YET. `priceFrom` is optional and every entry omits it, deliberately
 * — the client has not supplied lesson pricing (specification.md §13). An
 * omitted price renders as no price. A guessed one renders as a quote the
 * business has not agreed to honour.
 *
 * `depositAmount` is absent throughout and must stay absent: the payments
 * feature is off and this client takes no money on the site at all.
 */
export const services = servicesSchema.parse([
  {
    slug: "g2-lesson",
    name: "Private G2 lesson",
    description:
      "One-on-one instruction for G1 holders working towards the G2 road test — lane control, intersections, parallel and reverse parking, lane changes, and confident decisions in real traffic.",
    durationMinutes: 60,
  },
  {
    slug: "g-lesson",
    name: "Private G lesson",
    description:
      "Preparation for the full G road test, focused on highway entries and exits, merging, lane discipline, and holding safe habits at speed.",
    durationMinutes: 60,
  },
  {
    slug: "g1-test-prep",
    name: "G1 knowledge-test preparation",
    description:
      "Help getting through the G1 written knowledge test, covering road signs, rules of the road, and what to expect on the day.",
    durationMinutes: 60,
  },
]);
