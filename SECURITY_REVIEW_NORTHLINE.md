# Security review — Northline Driving School

**Date:** 2026-08-24 · **Reviewer:** Claude (Opus 5)
**Method:** the findings in `SECURITY_REVIEW.md` re-run against this client's own code.

**Result: 1 High, fixed. Everything else in the new surface already satisfies the kit's
review.**

## Scope, and why it is narrow

`SECURITY_REVIEW.md` is the template's review from 2026-08-06. Its twenty-two fixes are
**behaviour**, so they live in the kit and were inherited here at clone time — re-auditing
them would be auditing the template. `npm run check:drift` passes, which is the evidence
that none of them have been altered locally.

What that review cannot cover is the code written _for this client since_:

- `features/enrolment/` — the whole enquiry slice, including a public POST endpoint
- `app/api/enrolment/route.ts`
- `server/services/enrolmentEnquiryService.ts`
- `app/(admin)/dashboard/enrolments/page.tsx`
- `scripts/create-northline-admin.ts`
- the new blocks, pages and config content

That is the surface reviewed here.

---

## Finding

### MC-H1 · High · `scripts/create-northline-admin.ts`

**No environment guard on a script that resets an admin password.**

The script read whatever `DATABASE_URL` happened to be loaded and upserted the admin with
a freshly generated `passwordHash`. This is the kit's own **H5** repeated in new code:
`vercel env pull` writes a production connection string into `.env.local`, and from that
moment an innocuous-looking "create the admin" command would silently reset the live
admin's password and print the replacement to a terminal nobody is reading. The business
is locked out of its own dashboard, and the only copy of the new password is in
scrollback.

Nothing in the script said which database it was about to write to.

**Fixed**, in two independent parts:

1. **Host guard.** Local hosts run freely. Anything else refuses unless
   `ALLOW_PRODUCTION_ADMIN=1` is set, and with a terminal present the operator must type
   the host name back. Classification reuses `lib/seed-guard.ts::isNonProductionHost` —
   an allowlist, where an unfamiliar or unparseable URL counts as production because that
   is the safe direction when the answer is unknown.

   The seed's `assessSeed` is deliberately **not** reused: its wording is about deleting
   bookings and availability slots, which this script does not touch. Sharing the
   primitive is right; sharing the message would tell an operator something untrue at the
   moment they decide whether to proceed.

2. **Overwrite is opt-in.** Creating an admin that does not exist is safe; replacing the
   password of one that does is not, and it was the same keystroke. `--reset` separates
   them.

**Verified:**

| Case                                           | Result                        |
| ---------------------------------------------- | ----------------------------- |
| Production-looking `DATABASE_URL`, no override | Refused, **exit 1**, no write |
| Existing admin, no `--reset`                   | Refused, **exit 1**, no write |
| Admin row after both attempts                  | Unchanged                     |

---

## Checked, no issues found

Each row is a finding from `SECURITY_REVIEW.md` re-tested against this client's new code.

| Kit finding                                | What was checked here                                       | Result                                                                                                                                                                                                                  |
| ------------------------------------------ | ----------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **H1** unescaped email interpolation       | Every `${}` in both enrolment emails                        | All six user-controlled values pass through `escapeHtml`: name, interest, phone, email, pickup location, notes. Subjects additionally go through `sanitiseSubject`.                                                     |
| **H3** rate-limit key                      | `app/api/enrolment/route.ts`                                | Uses `guardPublicPost({ limitKey: "enrolment", max: 5 })`, so it inherits `lib/client-ip.ts` and the LRU-capped window. Confirmed live: a sixth request in a minute returned **429**.                                   |
| **H6** vulnerable dependencies             | `npm audit` after adding `motion@13`                        | **0 vulnerabilities.**                                                                                                                                                                                                  |
| **M3** content-type confusion              | Same route                                                  | `guardPublicPost` requires `application/json`.                                                                                                                                                                          |
| **M6** body size / malformed JSON          | Same route                                                  | Same guard: 100 KB cap and wrapped parse.                                                                                                                                                                               |
| **M7** email case normalisation            | `enrolment-enquiry.schema.ts`, `enrolmentEnquiryService.ts` | Lower-cased at the Zod boundary **and** again in the service, so the `[email]` index is consistent regardless of caller.                                                                                                |
| **L1** Zod issues echoed to callers        | Same route                                                  | Uses `validationError()`, which returns the first message only.                                                                                                                                                         |
| **L3** unguarded `"use server"` exports    | `features/enrolment/api/*`                                  | One such module. It exports a type (erased at runtime) and `setEnrolmentStatusAction`, which calls `requireAdmin()` first.                                                                                              |
| **L4** Server Action without runtime parse | `setEnrolmentStatusAction`                                  | `setEnrolmentStatusSchema.safeParse` before any write.                                                                                                                                                                  |
| **L6** customer data in logs               | `submit-enrolment-enquiry.ts`                               | Logs the enquiry id, never the address.                                                                                                                                                                                 |
| **L10** unbounded `take`                   | `enrolmentEnquiryService.list`                              | Defaults to `PAGE_SIZE` (100).                                                                                                                                                                                          |
| Mass assignment                            | `enrolmentEnquiryService.create`                            | Columns named one by one. `status` is absent, so an enquiry cannot arrive pre-`ENROLLED` and skip the queue. Confirmed live: posting `{"status":"ENROLLED"}` returns **400 Unrecognized key** and writes nothing.       |
| SQL injection                              | `queryRaw` / `executeRaw` / `*Unsafe` across new code       | Zero occurrences.                                                                                                                                                                                                       |
| XSS sinks                                  | `dangerouslySetInnerHTML` across the repo                   | Two, both inherited and both already assessed in the kit's review. None in new code.                                                                                                                                    |
| Stored XSS                                 | `enrolment-list.tsx`                                        | Student names, notes and pickup locations render as React children.                                                                                                                                                     |
| `href` injection                           | Every templated `href` in new components                    | `tel:` and `mailto:` have fixed schemes over Zod-validated values, so the scheme cannot be swapped for `javascript:`. Internal links interpolate a tier enum or a config slug. The maps link uses `encodeURIComponent`. |
| Query-parameter handling                   | `/book?package=` and `?lesson=`                             | Resolved to an option value and validated against the real options list before use; never rendered as HTML or as an `href`.                                                                                             |
| IDOR                                       | `/dashboard/enrolments`, `listEnrolmentEnquiries`           | `requireAdmin()` inside the read itself, not only on the page — it is exported from the feature barrel and returns every student's name, phone and email.                                                               |
| Client bundle                              | `NEXT_PUBLIC_` in new code                                  | None.                                                                                                                                                                                                                   |
| Secrets in git                             | `.gitignore`, tracked files                                 | Only `.env.example` and `.env.test.example` tracked. The generated `AUTH_SECRET` and admin password appear in no tracked file.                                                                                          |

---

## Worth knowing

**The kit's caveats still apply here**, unchanged: the CSP is report-only and blocks
nothing, the rate limiter is per-process and in-memory (so it resets on redeploy and does
not coordinate across serverless instances), `x-forwarded-for` is trusted, and the
honeypot is a filter rather than a control. All four are documented in
`SECURITY_REVIEW.md` and none are made worse by anything here.

**Two of the kit's findings were never applicable** to this client: L5 (session `maxAge`)
and L9 (password policy) both concern customer accounts, and that feature is off.

**Not audited by anyone yet:** nobody has signed in to the dashboard as an authenticated
admin and exercised it by hand. Every admin-side conclusion above is from reading the code
and from the automated checks, which is the same limitation the kit's review records about
itself.
