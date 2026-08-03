import { servicesSchema } from "../schema/content.schema";

export const services = servicesSchema.parse([
  {
    slug: "checkup-cleaning",
    name: "Checkup & Cleaning",
    description: "A routine exam and professional cleaning to keep your smile healthy.",
    durationMinutes: 45,
    priceFrom: 89,
  },
  {
    slug: "teeth-whitening",
    name: "Teeth Whitening",
    description: "In-office whitening treatment for a brighter smile in one visit.",
    durationMinutes: 60,
    priceFrom: 249,
  },
  {
    slug: "invisalign",
    name: "Invisalign",
    description: "Clear aligner therapy to straighten teeth discreetly and comfortably.",
    durationMinutes: 30,
    priceFrom: 3500,
    depositAmount: 10000,
  },
  {
    slug: "emergency-care",
    name: "Emergency Care",
    description: "Same-day appointments for toothaches, chips, and other dental emergencies.",
    durationMinutes: 30,
  },
]);
