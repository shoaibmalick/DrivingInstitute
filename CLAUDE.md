# CLAUDE.md

## Project Overview

This repo is the **canonical website starter kit** for premium marketing + light-booking
sites for small/medium service businesses (dental, law, restaurant, gym, salon,
construction, photography, and similar). Each client gets their own deployment cloned
from this template — see "Template vs Client Repo" below before editing anything
outside `/config`, `/content`, or `tailwind.config.ts` in a client repo.

Build status: this is the tooling scaffold (Milestone 0). Config layer, features, and
the database schema have not been built yet — see the plan doc referenced in git
history / the architecture plan for the full milestone sequence.

## Tech Stack

Next.js 16 (App Router, Turbopack) + TypeScript strict · Tailwind CSS v4 + shadcn/ui
(`base-nova` style) · Prisma + PostgreSQL (Supabase) — not yet installed · Auth.js
(admin auth; customer accounts optional, flagged) — not yet installed · Stripe
(per-client account) · Resend · UploadThing · Zod + react-hook-form · Framer Motion.

**Next.js 16 caveat:** this version may have breaking changes vs. older Next.js
conventions in training data. Read `node_modules/next/dist/docs/01-app/` before writing
App Router code and heed deprecation notices — see `AGENTS.md` for the same reminder
(Next.js's own convention, referenced from this file via the `@AGENTS.md` mechanism
elsewhere; kept here as an explicit prose note too).

## Architecture Rules

- Server Components by default. Add `"use client"` only where interactivity requires it.
- Feature slices in `/features/*` are self-contained: `components/hooks/api/schema/index.ts`.
  Never deep-import across features — only import another feature's public `index.ts`.
- `/components/blocks` are config-driven: they accept config/content as props/data, and
  never import a specific client's data directly.
- Every feature flag is read through `lib/features.ts::isFeatureEnabled` (to be added in
  Milestone 1) — never inline `process.env` or config lookups elsewhere. Disabled
  features must be unreachable both in the UI (not rendered) and at the route/API level
  (guarded, not just hidden).
- All external input (forms, webhooks, route handlers) validated with Zod at the
  boundary. Types are inferred from Zod schemas, never hand-duplicated.
- No `any`. No unchecked type assertions without a comment explaining why they're safe.

## Template vs Client Repo

This template repo is canonical. Client repos are clones with an `upstream` remote
pointed back here. Only `/config`, `/content`, `tailwind.config.ts`, `/prisma/seed.ts`,
and env vars are expected to diverge between client repos. If you need to change
anything in `/components`, `/features`, `/lib`, or `/server` for a client, fix it here
first, then `git merge upstream/main` into the client repo.

## Folder Structure

```
/app
  /(marketing)/                # public site routes — Server Components by default
  /(admin)/dashboard/           # protected admin routes (bookings/leads inbox)
  /api/                         # route handlers (webhooks: stripe, resend; feature APIs)
/components
  /ui/                          # shadcn primitives, generic, no business logic
  /blocks/                      # config-driven composed sections (Hero, ServicesGrid,
                                 # TeamGrid, Testimonials, ContactCTA, ...) — read config/
                                 # content as props, never import client-specific data
/features
  /<feature-name>/
    components/  hooks/  api/  schema/  index.ts
/config
  site.config.ts                # business identity, contact info, nav, SEO defaults
  theme.config.ts                # design tokens consumed by tailwind.config.ts
  features.config.ts             # feature flags, checked only via lib/features.ts
  content/
/lib                             # cn, rate-limit, email client, feature flag helper, zod helpers
/server
  services/                      # business-logic layer between route handlers/features and Prisma
/types
/hooks                           # generic cross-feature hooks only (useMediaQuery, etc.)
/prisma
  schema.prisma
  seed.ts                        # per-client seed data, safe to diverge per repo
tailwind.config.ts                # extends a shared base preset; per-client token overrides
```

Everything outside `/config`, `/content`, `tailwind.config.ts`, `/prisma/seed.ts`, and
env vars is expected to be identical across client repos.

## Conventions

- Hooks: `use<Feature><Verb>` (`useBookingSubmit`, `useLeadStatus`).
- Services (`/server/services`): `<entity>Service.ts`, one exported object per entity,
  called only from route handlers or feature `api/` files — never from components.
- Every mutation has an explicit loading, error, and success UI state — no bare
  try/catch swallowing errors silently.
- New DB tables only for data generated at runtime (bookings, leads, uploads, auth).
  Anything agency-authored (services, team, curated testimonials, business info)
  belongs in `/config`/`content`, not the database.

## Commands

- `npm run dev` / `npm run build` / `npm run lint` / `npm run typecheck`
- `npm run format` / `npm run format:check`
- `npx prisma migrate dev` / `npx prisma db seed` — once Prisma is added (Milestone 2)

## Feature-Addition Checklist

1. Create `/features/<name>/{components,hooks,api,schema,index.ts}`.
2. Define the Zod schema first; derive types from it.
3. Add the flag to `features.config.ts`; gate rendering and routes via
   `lib/features.ts::isFeatureEnabled`.
4. Wire into a `/components/blocks` entry only if it needs to appear in marketing pages.
5. Add loading/error/empty states.
6. If it introduces a new DB table, confirm it's runtime-generated data, not
   agency-authored content (see Conventions above) before adding it to `schema.prisma`.
7. Update this file if the feature introduces a new convention future features should
   follow.

## New-Client Onboarding Checklist

1. Clone template repo from latest tagged release; add `upstream` remote.
2. Fill `config/site.config.ts`, `theme.config.ts`, `features.config.ts`, `content/*`.
3. Set `tailwind.config.ts` token overrides.
4. Provision: Vercel project, Supabase project, Stripe account (client's own), Resend
   domain, UploadThing app. Populate env vars.
5. `npx prisma migrate deploy && npx prisma db seed`.
6. Deploy, verify Lighthouse a11y ≥ 95 and mobile responsiveness on the live site.

## Never Do

- Never hardcode a client's business content inside `/components` or `/features` — it
  belongs in `/config` or `/content`.
- Never bypass Zod validation "just this once" at a boundary.
- Never add a cross-feature deep import (import another feature's internals directly).
- Never add a DB table for content the agency authors — that's a config/content file.
- Never hack a one-off directly into shared `/components` or `/features` in a client
  repo — fix it in the template repo and merge it in.
