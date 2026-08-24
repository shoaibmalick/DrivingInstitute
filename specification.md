# MegaCity Driving School — Website Specification

**Status:** DRAFT v3 — package pricing supplied and live
**Date:** 2026-08-23
**Author:** Agency (Shoaib Malick)
**Built from:** `website-starter-kit` (`github.com/shoaibmalick/website-starter-kit`)
**Companion document:** `Content.md` — website copy (Part A) and competitor research (Part B)

---

## 0. How to read this document

| Marker       | Meaning                                                                                                               | What we need from you             |
| ------------ | --------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| **FACT**     | A real business detail, supplied and confirmed by the client.                                                         | Confirm it is still correct.      |
| **NEEDED**   | A business fact we do not have. Ships as a `REPLACE_WITH_*` sentinel that **blocks a production build** until filled. | Supply the value.                 |
| **PROPOSED** | An agency design decision — structure, wording, layout, flow.                                                         | Approve, or tell us to change it. |

Nothing here is an invented business fact. Where we don't know something it says NEEDED
rather than showing something plausible. §11.2 explains the incident behind that rule.

### What changed in v2

1. **The booking model changed fundamentally** — see §8. This was the largest consequence of
   the client's answers and it reshaped §1, §2, §7, §10 and §12.
2. Instructors page dropped; `/about` added.
3. Business identity filled in from client answers (§3).
4. Real service list replaces the speculative one (§5).
5. Package tier structure informed by competitor research (§6). **v3: prices, inclusions
   and the tier ladder are now supplied and live** — see §6.2 and §6.3.
6. Insurance and G2-timing wording resolved (§4.3).
7. Three broken markdown tables repaired.

---

## 1. Project summary

MegaCity Driving School needs a public marketing website with online **enrolment enquiries**
and a private admin dashboard for managing them.

The site is the **third client build** on our website starter kit, after Smile Studio Dental
and Golden Fork. Admin authentication, the dashboard shell, lead capture, the email
pipeline and the security model already exist and are shared across all client sites.

**There is no cart, no payment, no time slots and no availability calendar.** A student
chooses a package, optionally says when they would like to start, and leaves their details.
The school follows up by phone to arrange the rest.

### 1.1 What the kit gives us

- Admin dashboard, authentication, lead capture and the email pipeline on day one.
- Security decisions (public-POST guarding, admin authorisation, email escaping, no
  recipient fields on admin sends) inherited and centrally maintained.
- A bug fixed for any client is fixed for MegaCity too, via the upstream merge path.

### 1.2 What it constrains

**Behaviour is shared; presentation is yours.** MegaCity gets a completely custom look, but
validation, data access and auth logic must stay identical to the kit. A MegaCity-only
change to shared logic is a defect, not a feature — it strands the fix and the next client
inherits the bug. CI enforces this automatically.

---

## 2. Scope

### 2.1 What ships

| Feature                 | Status                     | Notes                                                                                      |
| ----------------------- | -------------------------- | ------------------------------------------------------------------------------------------ |
| **Enrolment enquiries** | **ON** — new, client-owned | Package selection, optional preferred start date, contact details, admin pipeline. See §8. |
| **Leads**               | **ON** (always)            | General contact enquiries. Part of the kit's core, not an optional flag.                   |

### 2.2 What does not ship

All six remain built and tested in the platform. They are switched off, not removed.

| Feature                               | Why off                                                                                                               | To enable later                            |
| ------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | ------------------------------------------ |
| **Booking** (kit's slot-based engine) | MegaCity has no time slots. The engine is slot-based at the schema level — see §8.1. Replaced by enrolment enquiries. | Would require real scheduled availability. |
| **Payments** (Stripe)                 | Client confirmed: no payment on the site at all.                                                                      | MegaCity's own Stripe account.             |
| **Quote calculator**                  | Pricing is a fixed three-tier table, not a computed estimate.                                                         | Per-service pricing factors in config.     |
| **Reviews** (customer-submitted)      | No existing Google reviews to seed from; needs staff moderation from day one.                                         | A decision to moderate.                    |
| **Customer accounts**                 | Client confirmed: students will not create accounts.                                                                  | Nothing technical.                         |
| **AI chatbot**                        | The FAQ page covers the same ground with no per-message cost.                                                         | An Anthropic API key.                      |

### 2.3 Out of scope this round

Production hosting and provisioning (Vercel, Supabase, Resend, UploadThing), domain setup,
live deployment, and the live-site Lighthouse audit. This round produces a site that runs
and is fully verifiable locally.

---

## 3. Business identity

| Field                      | Value                                                     | Status                                                   |
| -------------------------- | --------------------------------------------------------- | -------------------------------------------------------- |
| Trading name               | MegaCity Driving School                                   | **FACT**                                                 |
| Legal name                 | MegaCity Driving School                                   | **FACT** — same as trading name, so omitted from JSON-LD |
| Tagline                    | Over 30 years in service                                  | **FACT**                                                 |
| Phone                      | 416-249-3555                                              | **FACT**                                                 |
| Email                      | info-megacitydriving@gmail.com                            | **FACT**                                                 |
| Street                     | 1593 Wilson Ave, Suite 205, Jane & Wilson York Plaza      | **FACT**                                                 |
| City / Province / Postal   | North York, ON, M3L 1A5                                   | **FACT**                                                 |
| Country                    | Canada                                                    | **FACT**                                                 |
| Timezone                   | `America/Toronto`                                         | **FACT**                                                 |
| Currency                   | CAD                                                       | **FACT**                                                 |
| Hours                      | 9:00 AM – 7:00 PM                                         | **PARTIAL** — **which days?** See §3.1                   |
| MTO licence number         | Not displayed                                             | **FACT** — client's decision                             |
| Service area               | Greater Toronto Area and Durham Region                    | **FACT** — no individual towns named                     |
| Languages                  | English, Urdu, Hindi                                      | **FACT**                                                 |
| Transmission               | Automatic only                                            | **FACT**                                                 |
| Fleet detail               | Not displayed                                             | **FACT**                                                 |
| Pickup / drop-off          | All packages. Priced by location, arranged after enquiry. | **FACT**                                                 |
| G1 test prep               | Offered                                                   | **FACT**                                                 |
| Corporate / fleet          | Offered                                                   | **FACT**                                                 |
| Gift certificates          | Not offered                                               | **FACT**                                                 |
| Existing website / reviews | None                                                      | **FACT**                                                 |

### 3.1 The one gap left in this table

**Which days do the 9am–7pm hours apply to?** The config needs an opening and closing time
per weekday, and it drives both the site and the `LocalBusiness` structured data. Seven days
a week is the competitive norm — the nearest competitor publishes Monday to Sunday, 9–7 —
but we will not assume MegaCity's.

_On EST vs EDT:_ the client wrote "9 AM EST to 7 PM EST". Setting the timezone to
`America/Toronto` handles this correctly year-round, shifting between EST and EDT on its
own. Writing a fixed offset would make the hours wrong for eight months of the year.

### 3.2 Timezone is not cosmetic

Dates are formatted **on the server**, against the business's timezone rather than the
visitor's browser. The platform defaults to UTC. Left at UTC, a preferred start date can
render as the wrong day — and it will look correct to anyone testing from Ontario.

### 3.3 Structured data type

schema.org has **no `DrivingSchool` type**. (`DrivingSchoolVehicleUsage` exists but describes
a _vehicle_, not a business.) `AutomotiveBusiness` is real but its subtypes are all dealers,
repair shops and rentals, and it is not in our platform's allowed list.
`EducationalOrganization` is not a `LocalBusiness` subtype, so it would forfeit the
local-search treatment that matters most here.

**DECIDED:** `LocalBusiness`. Honest, already supported, and it keeps address, hours and geo
treatment.

---

## 4. Domain background

### 4.1 The licence path

Ontario is graduated: **G1 → G2 → G**. A student writes the G1 knowledge test, holds G1
while learning, takes a road test for G2, and a further road test for full G.

### 4.2 BDE is a fixed 40 hours

An MTO-approved Beginner Driver Education course is **20 hours** online or classroom,
**10 hours** in-car, and **10 hours** flexible/homework. Completion is certified to the MTO.

**Consequence for the pricing page:** every approved school in Ontario teaches the identical
core, so tiers **cannot** honestly differ on curriculum. §6 is built on that.

The client has confirmed both the online and in-class routes are available for the 20-hour
component.

### 4.3 The two claims — RESOLVED

- **Earlier G2 eligibility.** BDE graduates may attempt the G2 road test after 8 months
  instead of 12. This is a regulatory fact and is stated plainly.
- **Insurance discount.** Stated as _conditional_: graduates may be eligible, and should
  confirm with their own insurer. **No percentage is published.** The client used this same
  conditional framing in their own content, which settles it.

A further MTO requirement worth surfacing on the site: **the BDE course must be completed
within one year of registering.**

---

## 5. What MegaCity sells

Replaces the speculative list in v1. From the client's own content:

| Offering                       | Detail                                                                                                                              | Pricing                                             |
| ------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| **MTO-approved BDE course**    | The full 40 hours, in three package tiers. See §6.                                                                                  | NEEDED                                              |
| **Private G2 lessons**         | Lane control, intersections, parking, lane changes, decision-making in traffic. Hourly or as a road-test package.                   | **$55/hr; road-test packages $205–$610, tax incl.** |
| **Private G lessons**          | Highway driving, merging, lane discipline, confidence at speed. Hourly or as a road-test package including use of a school vehicle. | **$60/hr; road-test packages $215–$655, tax incl.** |
| **G1 knowledge-test prep**     | Confirmed as offered.                                                                                                               | NEEDED                                              |
| **Corporate / fleet training** | Confirmed as offered.                                                                                                               | NEEDED                                              |

**Note.** The competitor researched in `Content.md` offers **no** corporate or fleet training
and sells **no** named refresher product. Both are openings for MegaCity — corporate is
already confirmed as offered but has no copy written for it yet.

**Open question:** does MegaCity offer **refresher lessons** for drivers returning after a
long break? A real audience that nothing in the current content addresses.

---

## 6. Packages — Silver / Gold / Platinum

### 6.1 Structure

Per §4.2 the 40-hour BDE core is identical in all three tiers, so it is stated **once, above
the table** rather than repeated in every column where it would read as a difference.

### 6.2 What the tiers should differ on — PROPOSED

Competitor research (`Content.md` Part B) shows a tighter ladder than the market averages
quoted in v1. All three of that competitor's tiers carry the same 10 in-car hours; the
entire ladder is built from two upgrades:

- **Silver → Gold:** road-test car rental.
- **Gold → Platinum:** 2 extra in-car hours.

That is worth understanding rather than just copying: the tier upgrade that sounds most
valuable is a service the school already owns — its own car for an hour — rather than a
large block of instructor time. It is a good margin structure.

**SUPPLIED by the client and now live:**

|                                                           | Silver            | Gold              | Platinum          |
| --------------------------------------------------------- | ----------------- | ----------------- | ----------------- |
| MTO-approved BDE (20h online + 10h homework + 10h in-car) | Included          | Included          | Included          |
| Pickup and drop-off                                       | Included          | Included          | Included          |
| Course completion filed with the MTO                      | Included          | Included          | Included          |
| Road-test vehicle                                         | —                 | **Yes**           | **Yes**           |
| Extra in-car hours                                        | —                 | —                 | **+2 (12 total)** |
| Price                                                     | **$550.00 + HST** | **$700.00 + HST** | **$760.00 + HST** |

The ladder is exactly the two upgrades the research predicted: +$150 buys the road-test
vehicle, a further +$60 buys two extra in-car hours.

### 6.3 Three things carried over from the brief that were NOT published as given

The client's package brief was written from the competitor's page, and three details came
with it that are wrong for MegaCity. All three are recorded in `config/content/packages.ts`
so they are decisions on the record rather than silent edits.

1. **"+ GST" → "+ HST".** Ontario has had a harmonised sales tax since 2010. The 13% being
   charged **is** the HST; there is no 13% GST. Publishing "+ GST" would misstate the tax on
   every price on the site. Corrected without asking, because it is a fact rather than a
   preference. Held in one constant, `TAX_NOTE`.

2. **"Car Rental For Road Test In Oshawa" → "Use of our car for your road test".** Oshawa is
   the competitor's test centre, in Durham. MegaCity operates from North York. The wording
   now used is true wherever the test is booked. **Still NEEDED:** which DriveTest centre(s)
   MegaCity actually serves — naming the real one is better copy and better local SEO.

3. **The prices are identical to the competitor's, to the cent** — $550 / $700 / $760, same
   tax treatment, same ladder. Matching a competitor is a legitimate strategy, but it should
   be a decision rather than an artefact of the brief being drafted from their page.
   **Flagged to the client for confirmation.**

Also note the inclusion wording: the brief said "20 Hours Asynchronous Online Instruction",
which is the competitor's delivery model. MegaCity confirmed in §4.2 that **both online and
in-class** are available, so the site says "20 hours of instruction, online or in class".
Copying the narrower phrasing would have quietly withdrawn an option the client offers.

### 6.3.1 Two tax conventions on one site — NEEDS A DECISION

The BDE packages are quoted **plus HST** ($550.00 + HST). The private lessons are quoted
**tax included** ($55, $205 …). Both come straight from the client's brief and both are
reproduced faithfully.

They are still two different conventions on one site, and a visitor pricing a course
against a handful of lessons is being asked to convert between them. Whichever is chosen,
it should be used throughout — `TAX_NOTE` in `config/content/packages.ts` and
`LESSON_TAX_NOTE` in `config/content/lesson-packages.ts` are the only two places to change.

### 6.4 Technical treatment

Package tiers live in **configuration, not the database**. The test is _who owns the
decision_: how many hours a tier includes is a product decision made once, not something the
front desk edits daily. Prices are stored as **display strings** rather than numbers, because
"from $650" and "$650" say different things and neither is arithmetic — nothing on this page
is added up.

---

## 7. Sitemap

| Page         | Contents                                                                                                                                                                   |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`          | Hero · the three claims (MTO-approved, conditional insurance discount, 8-month G2) · package summary · licence path · testimonials · service area · enquiry call to action |
| `/courses`   | BDE explained with its 40-hour breakdown; G2 lessons; G lessons; G1 prep; corporate/fleet                                                                                  |
| `/packages`  | The §6 comparison, with the fixed core stated once above it                                                                                                                |
| `/about`     | History, why choose us, mission — from the client's copy                                                                                                                   |
| `/faq`       | **Content NEEDED** — structure proposed in §7.1                                                                                                                            |
| `/book`      | The enrolment enquiry form (§8)                                                                                                                                            |
| `/contact`   | Phone, email, address, map, hours, enquiry form                                                                                                                            |
| `/dashboard` | Private admin. Enrolment enquiries, leads, settings. Unreachable without login.                                                                                            |

**Dropped:** `/instructors` — client confirmed not needed.
**No availability or slot-management screens anywhere.**

### 7.1 FAQ structure — PROPOSED, answers NEEDED

How long BDE takes · online vs in-class for the 20 hours · when in-car lessons can start ·
what to bring · the 8-month G2 rule · the one-year completion rule · insurance discount
(conditional) · using a school car for the road test · which test centres · pickup areas ·
**cancellation and rescheduling policy** · payment methods · automatic-only.

---

## 8. Enrolment enquiries — the booking model

### 8.1 Why this is not the kit's booking feature

The client's requirement is no time slots and no availability calendar: pick a package,
optionally give a preferred start date, leave contact details.

**The kit cannot express that.** In its schema `Booking.slotId` is a **required,
non-nullable foreign key** to `AvailabilitySlot`. A booking without a slot cannot exist. The
whole engine — capacity counting, the public calendar, the availability dashboard — is built
on slots. This is not a flag we can turn off; it is what a booking _is_ in the kit.

Bending it inside MegaCity's repo would mean privately forking shared scheduling logic —
precisely what the platform forbids, because the fix strands here and the next client
inherits the old behaviour.

### 8.2 What we build instead

A **client-owned enrolment-enquiry feature**, modelled on Golden Fork's catering-enquiry
slice, which solved this identical problem: a package-tier enquiry with no slot, its own
status pipeline, and its own dashboard page. Its own design notes argue why such a thing is
not folded into `Lead` — _"a qualified sales lead with a pipeline, not a message with a
reply."_ That is exactly an enrolment enquiry.

Because this **adds** files rather than modifying shared ones, MegaCity should need no
behavioural-divergence exceptions at all — unlike Golden Fork, which needed three.

### 8.3 The flow

1. Student picks a **package tier** or a lesson type.
2. **Optionally** picks a preferred start date. Explicitly optional — it can be settled by
   phone later. Bookable up to **1 year** ahead (client-confirmed), which also aligns with
   the MTO's one-year completion rule.
3. Enters **name, email and phone — all required**.
4. Optionally gives a pickup location, since pickup pricing depends on it.
5. Submits. A confirmation email goes to the student and a notification to the school, and
   the enquiry appears in `/dashboard/enrolments`.
6. The page recommends calling the school as well (client-confirmed).

### 8.4 Still needed

- **Cancellation and rescheduling policy** — notice required and any late fee. It belongs on
  the form and in the confirmation email.
- **Should the form capture a pickup postal code?** RECOMMENDED — pickup pricing depends on
  location, so collecting it turns a follow-up call into a quote.

---

## 9. Visual identity

**PROPOSED direction.** Driving-school sites in this market are overwhelmingly generic:
stock photography, primary blue, clip-art road signs. The opportunity is to look like a
professional instruction provider with thirty years behind it, not a discount service.

- **Tone:** calm, competent, reassuring. Most visitors are nervous. Confidence, not
  excitement.
- **Photography:** real cars, real lessons. Stock imagery undermines exactly the trust this
  business runs on.
- **Typography:** a clear scale with genuinely legible body text — this audience reads on
  phones, and a meaningful share are older drivers.
- **Colour:** one confident brand colour plus an accent, defined as design tokens.
- **Motion:** interactive and eye-catching, as the client asked, in the manner of the Golden
  Fork build — a crossfading full-bleed hero and reveal-on-scroll sections.
- **Accessibility:** Lighthouse a11y ≥ 95, real focus states, contrast that holds at the
  sizes actually used.

### 9.1 Hero image specifications — for the client

The hero is full-bleed at `100vw`, minimum height `78svh`, with a dark bottom-weighted
gradient carrying the headline.

| Requirement   | Specification                                                                      |
| ------------- | ---------------------------------------------------------------------------------- |
| Dimensions    | 2400 × 1600 px minimum, landscape                                                  |
| Format        | JPEG or WebP                                                                       |
| **File size** | **≤ 400 KB each**                                                                  |
| Count         | 3–4 for the crossfade                                                              |
| Composition   | Subject in the **upper two-thirds** — the bottom third sits under the gradient     |
| Avoid         | Text or logos baked into the image                                                 |
| Subject       | Real cars and lessons. **Automatic vehicles only** — that is what MegaCity teaches |
| Privacy       | No readable licence plates; no identifiable faces without written consent          |

**Why the file-size cap is strict:** the Golden Fork build ships 1.5–2.5 MB PNGs in this
slot. That is a real drag on Largest Contentful Paint and would fight the Lighthouse target
above. A 400 KB JPEG at these dimensions is visually indistinguishable in a full-bleed hero.

**Also needed:** a wordmark or logo in SVG, and one wide shot for the `/about` header.

### 9.2 Implementation route — DECIDED

The **Golden Fork route**: custom blocks and pages on the kit's token layer, rather than
rewriting the token layer as Smile Studio did. Golden Fork's stylesheet is byte-identical to
the kit's and it does not look templated. Lower risk, less merge friction, same result.

---

## 10. Data model

One new table: **`EnrolmentEnquiry`** — package tier (SILVER/GOLD/PLATINUM), **optional**
preferred start date, required name/email/phone, service interest, optional pickup location,
free-text notes, status pipeline, timestamps.

Everything else uses existing tables: `Lead`, `AdminUser`, `SiteSettings`, `EmailSettings`,
`MailMessage`, `AuditEvent`.

**Not used:** `AvailabilitySlot`, `Booking`, `BookingNote` — the slot-based engine (§8.1).

Packages, services and FAQ content are **configuration files**, not tables (§6.4).

---

## 11. Technical notes

### 11.1 Feature flags default to off

A feature added to the platform later defaults to off here, so an upstream merge can never
silently switch something on in a live client site.

### 11.2 Placeholder safety — why this document says NEEDED so often

Missing business facts ship as `REPLACE_WITH_*` sentinels that **fail the production build**.
A sibling client repo carried an invented address, phone number and opening hours inside its
`LocalBusiness` structured data for weeks, code-complete in that state. A plausible invented
fact reads as real to a search engine, and a human reviewer did not catch it. So the build
refuses instead.

**MegaCity's sentinel list:** business hours (days), Silver/Gold/Platinum prices, road-test
centre name, cancellation policy, hero images.

**This extends to competitor material.** `Content.md` Part B holds a competitor's real
prices. Those are sentinel-guarded here too: adopting them requires the client's explicit
written decision, not a default.

### 11.3 Clone into a non-empty directory

This spec and `Content.md` already live in the project folder, and `git clone` refuses a
non-empty target. Handled at setup: the documents move aside and are restored after cloning.

### 11.4 Local development

MegaCity gets its own database in the shared local Postgres container and its own dev port —
Smile Studio and Golden Fork already occupy ports on this machine. Its `AUTH_SECRET` is
generated fresh; secrets are never shared between clients.

### 11.5 Admin credentials

Real admin credentials are set directly in MegaCity's database. The development seed defaults
ship blank on purpose, so a live admin account cannot leak out of a copied environment file.

---

## 12. Acceptance criteria

1. Type checking, linting and the full test suite pass.
2. The behavioural drift check passes — proving MegaCity has not privately forked shared
   logic while adding the enrolment slice.
3. An enrolment enquiry can be submitted end to end locally, with and without a preferred
   start date, and the row lands with the correct Toronto date.
4. The confirmation email reports `delivered` rather than merely resolving.
5. `/dashboard` is unreachable logged out; real credentials work and seed defaults do not.
6. No slot, availability or payment UI is reachable anywhere on the site.
7. No `REPLACE_WITH_*` sentinel appears in any rendered page.
8. Responsive, with Lighthouse a11y ≥ 95 and a hero that does not wreck LCP.

---

## 13. Outstanding items

**Blocking the packages page:**

1. Silver / Gold / Platinum — what each includes and what it costs (§6.2).
2. Which DriveTest centre MegaCity uses (§6.3).
3. Tax display: included, or plus HST (§6.3).

**Blocking a production build:** 4. Which days the 9am–7pm hours cover (§3.1). 5. Cancellation and rescheduling policy (§8.4). 6. Hero images and logo, to §9.1.

**Content:** 7. FAQ answers (§7.1). 8. ~~Prices for G2 and G lessons and road-test packages~~ — supplied and live (§5). 9. Copy for corporate/fleet training (§5). 10. Whether refresher lessons are offered (§5).

**Decisions:** 11. Should the enquiry form capture a pickup postal code? Recommended (§8.4). 12. Confirm the six deferred features (§2.2).

---

## 14. Answered — for the record

| Question                              | Answer                                                         |
| ------------------------------------- | -------------------------------------------------------------- |
| Pickup and drop-off?                  | Yes, all packages. Priced by location, arranged after enquiry. |
| Classroom or online for the 20 hours? | Both available.                                                |
| Manual transmission?                  | Automatic only.                                                |
| G1 knowledge-test prep?               | Yes.                                                           |
| Corporate or fleet clients?           | Yes.                                                           |
| Gift certificates?                    | Not currently.                                                 |
| Existing website to migrate?          | None.                                                          |
| Existing Google reviews?              | None.                                                          |
| Instructors page?                     | Not needed.                                                    |
| Payment on the site?                  | None.                                                          |
| Booking horizon?                      | 1 year, and recommend calling the school too.                  |
| Service area?                         | GTA and Durham Region, no individual towns named.              |

---

_End of DRAFT v2._
