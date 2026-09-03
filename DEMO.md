# Northline Driving School — demo brief

**Status:** demonstration build · **Built from:** `website-starter-kit`
(`github.com/shoaibmalick/website-starter-kit`)

---

## 0. Read this first

**Northline Driving School is fictional.** Nobody runs it, no one answers the phone, and
the address is not a place. It exists to show what the starter kit produces for a service
business whose booking model the kit does not natively support.

Two consequences run through the whole repo:

1. **The contact details are drawn from ranges reserved for fiction** — the `555-01xx`
   phone block, the `.example` TLD that can never be registered, and a street address that
   is not a real one. See the header of `config/site.config.ts`.
2. **The site is noindexed twice over** — `robots: { index: false, follow: false }` in
   `app/layout.tsx` and `Disallow: /` in `app/robots.ts`. A fictional business does no harm
   until a search engine presents it to somebody as real. Both halves must go together if
   this ever becomes a real client; removing one alone is the state to avoid.

**On "the client" in code comments.** This repo was rebranded from a real client's build,
and its comments record decisions as a brief a client gave. Read those as the fictional
brief this demo is written against, not as claims about a real business. Where a comment
records something genuinely verifiable — a Ministry rule, a schema.org constraint — it is
marked as such and is true.

**This document replaces the original `specification.md` and `Content.md`**, which held a
real client's business facts and competitor research and had no place in a demo. Section
numbers below are unchanged from that document, because comments across the code cite them.

---

## 3.3 Structured data type

schema.org has **no `DrivingSchool` type**. `DrivingSchoolVehicleUsage` exists but describes
a _vehicle_, not a business. `AutomotiveBusiness` is real, but its subtypes are dealers,
repair shops and rentals, and it is not in the kit's allowed list. `EducationalOrganization`
is not a `LocalBusiness` subtype, so it would forfeit the address, hours and geo treatment
that matters most for a neighbourhood driving school.

**DECIDED:** `LocalBusiness`. Honest, already supported, and it keeps the local-search
treatment.

---

## 4.3 The two claims

Two things a driving school is tempted to overstate, and how this site states them:

- **Earlier G2 eligibility.** Beginner Driver Education graduates may attempt the G2 road
  test after 8 months rather than 12. This is a regulatory fact and is stated plainly.
- **Insurance discount.** Stated as _conditional_ — graduates may be eligible and should
  confirm with their own insurer. **No percentage is published anywhere on the site.** A
  specific number is a claim about somebody else's pricing that the school cannot honour.

A further Ministry requirement worth surfacing: the BDE course must be completed within one
year of registering. That is also where the enquiry form's one-year horizon comes from.

---

## 7. Sitemap

| Page         | Contents                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------ |
| `/`          | Hero · the three claims · package summary · licence path · service area · enquiry call to action |
| `/courses`   | BDE and its 40-hour breakdown; G2 lessons; G lessons; G1 prep; corporate and fleet               |
| `/packages`  | The tier comparison, with the fixed core stated once above it                                    |
| `/about`     | History, why choose us, mission                                                                  |
| `/faq`       | The questions a student actually asks before paying                                              |
| `/book`      | The enrolment enquiry form (§8)                                                                  |
| `/contact`   | Phone, email, address, hours, enquiry form                                                       |
| `/dashboard` | Private admin. Enrolment enquiries, leads, settings. Unreachable without login.                  |

**No `/instructors` page**, and `config/content/team.ts` is deliberately empty — the brief
asks for no named instructors. **No availability or slot-management screens anywhere**, for
the reason in §8.1.

---

## 8. Enrolment enquiries — the booking model

The brief is: no time slots and no availability calendar. Pick a package, optionally give a
preferred start date, leave contact details. Someone calls back.

### 8.1 Why this is not the kit's booking feature

**The kit cannot express that.** In its schema `Booking.slotId` is a **required,
non-nullable** foreign key to `AvailabilitySlot`. A booking without a slot cannot exist, and
the whole engine — capacity counting, the public calendar, the availability dashboard — is
built on slots. This is not a flag to turn off; it is what a booking _is_ in the kit.

Bending that inside a client repo would mean privately forking shared scheduling logic,
which is exactly what the template rules forbid: the fix strands in one repo and the next
client inherits the old behaviour.

### 8.2 What we build instead

A **client-owned enrolment-enquiry slice** (`features/enrolment/`), modelled on the Golden
Fork build's catering-enquiry feature, which solved the identical problem: a package-tier
enquiry with no slot, its own status pipeline, and its own dashboard page. It is not folded
into `Lead` because it is a qualified enquiry with a pipeline, not a message with a reply.

Because it **adds** files rather than modifying shared ones, this repo needs almost no
behavioural-divergence exceptions — see `drift-allow.json`, which carries one, for a
template defect rather than a preference here.

### 8.3 The flow

1. Student picks a package tier or a lesson type.
2. **Optionally** picks a preferred start date — settled by phone later if they would rather.
   Bookable up to one year ahead, which aligns with the Ministry's completion rule.
3. Enters name, email and phone. All required.
4. Optionally gives a pickup location, since pickup pricing depends on it.
5. Submits. A confirmation goes to the student, a notification to the school, and the
   enquiry appears in `/dashboard/enrolments`.
6. The page recommends calling as well. A form is the slowest way to reach a small business.

---

## 9.1 Hero image specification

The hero is full-bleed at `100vw`, minimum height `78svh`, with a dark bottom-weighted
gradient carrying the headline.

| Requirement   | Specification                                                                  |
| ------------- | ------------------------------------------------------------------------------ |
| Dimensions    | 2400 × 1600 px minimum, landscape                                              |
| Format        | JPEG or WebP                                                                   |
| **File size** | **≤ 400 KB each**                                                              |
| Count         | 3–4 for the crossfade; one is a supported state and renders as a still         |
| Composition   | Subject in the **upper two-thirds** — the bottom third sits under the gradient |
| **Avoid**     | **Any other business's name, logo, livery or signage** — see below             |
| Subject       | Automatic vehicles only, since that is what the school teaches                 |
| Privacy       | No readable licence plates; no identifiable faces without written consent      |

**The branding rule is the one that has actually bitten.** This repo shipped three hero
photographs and lost two of them: a car carrying another driving school's logo across the
door and roof sign, and a second showing the same name on a door panel beside DriveTest
centre signage, which asserts a relationship with the Ministry's testing contractor that no
school has. On a site those read as claims about the business whose site it is.

**Why the file-size cap is strict:** a sibling build ships 1.5–2.5 MB PNGs in this slot,
which is a real drag on Largest Contentful Paint. At these dimensions a 400 KB JPEG is
visually indistinguishable in a full-bleed hero.

---

## 13. Outstanding

Left open deliberately, as a demo rather than a deliverable:

1. **Lesson pricing.** `config/content/services.ts` publishes no per-hour price; the
   packages page carries the priced tiers. Real pricing is a client fact.
2. **A wordmark.** The header and footer draw an `N` monogram in the site's own type. It is
   a deliberate stand-in for a real identity, not a missing asset — see `site-header.tsx`.
3. **Cancellation and rescheduling policy.** Named in the FAQ as the school's to set. It
   belongs on the enquiry form and in the confirmation email once a real business sets one.
