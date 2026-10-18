import { featuresConfigSchema } from "./schema/features.schema";

/**
 * Northline Driving School — feature flags.
 *
 * Everything the kit ships optionally is OFF, and `booking` being off is the
 * one that needs explaining, because this site plainly does take bookings.
 *
 * The kit's booking feature is slot-based to its foundations: `Booking.slotId`
 * is a required, non-nullable FK to `AvailabilitySlot`, so a booking without a
 * slot cannot exist. Northline has no timetable to publish — a student picks a
 * package, optionally says roughly when they want to start, and the school
 * arranges the rest by phone. Turning the flag on would offer a calendar of
 * appointment times nobody schedules, and require staff to maintain
 * availability that means nothing.
 *
 * So what this site calls "booking" is a separate, client-owned enrolment
 * enquiry — see features/enrolment/ and DEMO.md §8. It is not a fork
 * of the kit's booking engine; it sits alongside it and leaves it untouched.
 *
 * The rest, briefly:
 *   payments        — the client has no Stripe account and wants no payment on
 *                     the site at all.
 *   quoteCalculator — pricing is a fixed three-tier table, not a computation.
 *   reviews         — no existing reviews to seed from, and it needs staff
 *                     moderation from day one.
 *   customerAccounts — the client confirmed students will not create accounts.
 *   aiChatbot       — the FAQ page covers the same ground with no per-message
 *                     cost.
 *
 * And the one that is on:
 *   g1TestPrep      — the free G1 practice test at /g1-practice-test, with its
 *                     question bank editable at /dashboard/g1-questions. Needs
 *                     no credentials, so there is nothing to wait on.
 *
 * None of these are removed, only off. Each can be switched on later without
 * restructuring.
 */
export const featuresConfig = featuresConfigSchema.parse({
  booking: false,
  quoteCalculator: false,
  reviews: false,
  payments: false,
  customerAccounts: false,
  aiChatbot: false,
  g1TestPrep: true,
});
