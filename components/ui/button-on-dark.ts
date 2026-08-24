/**
 * Secondary-action button styling for the dark `ink` bands.
 *
 * The kit's `outline` variant sets `bg-background` — white — but deliberately
 * sets no text colour, so it inherits from its parent. That is correct on a
 * light page and silently broken on a dark one: inside an ink section the
 * inherited colour is `ink-foreground`, so the button renders as white text on
 * a white pill. It is not subtle-looking, it is genuinely unreadable, and it
 * was shipping on the hero and the homepage call-to-action before a screenshot
 * caught it.
 *
 * Compose with `cn()` after `buttonVariants(...)` so tailwind-merge drops the
 * conflicting `bg-background`:
 *
 *   cn(buttonVariants({ variant: "outline", size: "lg" }), BUTTON_ON_DARK)
 *
 * A constant rather than a new `variant` on the shared button: the fix belongs
 * upstream as a proper variant, and keeping it here means the eventual merge is
 * a deletion rather than a conflict.
 */
export const BUTTON_ON_DARK =
  "border-ink-foreground/30 bg-transparent text-ink-foreground hover:bg-ink-foreground/10 hover:text-ink-foreground";
