/**
 * SEED DATA, NOT LIVE CONTENT.
 *
 * The roster lives in the database, so the client can edit it at
 * /dashboard/settings without a redeploy (see CLAUDE.md's client-editable
 * settings note). This file is copied in once — the first time a repo has no
 * TeamMember rows — and is inert after that.
 *
 * So editing it will appear to do nothing on a site that has already run.
 * Change the team from the dashboard instead. This still matters for a freshly
 * cloned client repo, which renders exactly what is written here until someone
 * edits it.
 */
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
