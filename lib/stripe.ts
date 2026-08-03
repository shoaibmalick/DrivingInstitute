import Stripe from "stripe";

// Unlike lib/email.ts, callers must NOT silently no-op when this is null —
// skipping payment collection while still confirming a booking would be a
// real bug, not a harmless missing side effect. Treat `stripe === null` as a
// hard configuration error wherever a deposit is actually required.
export const stripe = process.env.STRIPE_SECRET_KEY
  ? new Stripe(process.env.STRIPE_SECRET_KEY)
  : null;

export class StripeNotConfiguredError extends Error {
  constructor() {
    super("Payments are enabled but STRIPE_SECRET_KEY is not configured.");
    this.name = "StripeNotConfiguredError";
  }
}
