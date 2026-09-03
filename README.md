# Northline Driving School

A demonstration build on the [website starter kit](https://github.com/shoaibmalick/website-starter-kit).

**The business is fictional.** Nobody runs Northline Driving School, the phone number is
from the `555-01xx` block reserved for fiction, and the email sits on the `.example` TLD
that can never be registered. The site is noindexed at both the crawler and the page level
so it can never be presented to somebody as a real listing.

Read **[`DEMO.md`](./DEMO.md)** before changing anything — it explains the fiction, the
decisions the code comments cite, and the rule that cost this repo two of its three hero
photographs.

## What it demonstrates

A service business whose booking model the kit does not natively support. The kit's
`Booking` requires an `AvailabilitySlot`; a driving school takes enquiries against a package
with no timetable at all. So this repo carries its own `features/enrolment/` slice —
additive, not a fork of shared scheduling logic — plus its own dashboard pipeline for
handling those enquiries. `DEMO.md` §8 is the argument.

## Running it

```bash
docker compose up -d      # local Postgres, dev and test databases
npm install
npm run db:migrate
npm run db:seed
npm run dev
```

An admin user for `/dashboard` comes from `SEED_ADMIN_EMAIL` / `SEED_ADMIN_PASSWORD` in
`.env.local`; both ship blank, and the seed skips the admin user when they are. For a
deployed database use `scripts/create-admin.ts` instead — the seed refuses to run against
anything that is not a recognised local host, because it opens by deleting every booking.

## Checks

```bash
npm run typecheck && npm run lint && npm run format:check
npm run test:db:setup && npm test
npm run check:drift -- --fetch    # behavioural divergence from the template
```

`check:drift` is the one worth understanding: presentation is expected to diverge from the
template, behaviour is not. Anything it reports as `DIVERGED` or `MISSING` in `lib/`,
`server/services/`, `auth.ts` or `proxy.ts` is a fix that belongs upstream in the kit rather
than here.
