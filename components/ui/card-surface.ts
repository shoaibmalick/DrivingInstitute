/**
 * The one card treatment, defined once.
 *
 * Every card grid on this site — the three BDE claims, the lesson types, the
 * licence-path steps, the package tiers — used to carry its own
 * `border-border bg-card rounded-xl border p-6`. Four copies of the same four
 * decisions is how the fifth ends up subtly different, and it is why the hover
 * states were missing entirely: there was no single place to add them.
 *
 * ## What the hover actually does, and why it is this and not more
 *
 * Three things, all cheap and all reversible: the border warms toward the brand
 * colour, the surface lifts 2px, and a soft shadow appears under it. That is
 * enough to say "this is a thing, and it is grouped" without implying the whole
 * card is clickable — which matters, because most of these cards are not links.
 * A scale transform would imply clickability and would also blur text mid-
 * transition on a non-retina screen.
 *
 * `duration-200` because hover feedback that takes longer than about a fifth of
 * a second stops reading as a response to the pointer and starts reading as the
 * page thinking.
 *
 * ## Reduced motion
 *
 * The translate is dropped under `motion-reduce`, the colour change is not.
 * A border shifting hue is not motion and removing it would cost the
 * affordance for no benefit — WCAG's concern is movement, not change.
 */
export const CARD_SURFACE =
  "border-border bg-card rounded-xl border transition-all duration-200 hover:border-primary/45 hover:shadow-lg hover:shadow-primary/5 motion-safe:hover:-translate-y-0.5";

/**
 * The same surface for a card that genuinely is a link or button.
 *
 * Adds the keyboard affordance. Anything interactive needs a visible focus
 * ring, and `focus-visible` rather than `focus` so it appears for keyboard
 * users without following every mouse click.
 */
export const CARD_SURFACE_INTERACTIVE = `${CARD_SURFACE} focus-visible:ring-ring/50 focus-visible:ring-3 focus-visible:outline-none`;
