import { teamMembersSchema } from "../schema/content.schema";

export const team = teamMembersSchema.parse([
  {
    slug: "dr-jane-park",
    name: "Dr. Jane Park",
    role: "Lead Dentist, DDS",
    bio: "Dr. Park has practiced general and cosmetic dentistry in Springfield for over 12 years.",
  },
  {
    slug: "dr-miguel-santos",
    name: "Dr. Miguel Santos",
    role: "Associate Dentist, DDS",
    bio: "Dr. Santos specializes in restorative dentistry and same-day emergency care.",
  },
  {
    slug: "amy-chen",
    name: "Amy Chen",
    role: "Dental Hygienist, RDH",
    bio: "Amy has been keeping Acme Dental patients' smiles healthy for over 8 years.",
  },
]);
