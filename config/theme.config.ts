import { themeConfigSchema } from "./schema/theme.schema";

/**
 * Northline Driving School — design tokens.
 *
 * There is no logo and no brand guidelines — the header and footer draw a
 * monogram in this palette's own type rather than loading an asset — so this
 * palette IS the identity rather than a match to one. Written to be replaced
 * in one edit if real brand colours ever arrive.
 *
 * The reasoning, so the next person can argue with it rather than guess at it:
 *
 * Driving-school sites in this market are almost uniformly bright primary blue
 * with clip-art road signs, which reads as a discount service. A school
 * claiming three decades of teaching should look like it. So the primary is a
 * deep, desaturated navy — closer to institutional than to cheerful — and the
 * warmth comes from a single amber accent used sparingly on calls to action.
 *
 * Amber rather than a second blue or a green because it has to survive being
 * the one bright element on an otherwise sober page, and because green on a
 * driving site reads as a traffic light and invites the whole clip-art
 * vocabulary back in.
 *
 * `ink` is the navy again rather than near-black: the hero and the footer are
 * full-bleed dark bands, and a true black band under a navy palette looks like
 * a rendering failure rather than a choice.
 */
export const themeConfig = themeConfigSchema.parse({
  name: "Northline Navy",
  colors: {
    background: "oklch(1 0 0)",
    foreground: "oklch(0.21 0.03 250)",

    // Deep navy. Dark enough that white text on it clears AA comfortably at
    // body size, which matters because it carries the primary buttons.
    primary: "oklch(0.42 0.09 250)",
    primaryForeground: "oklch(0.99 0 0)",

    // A pale wash of the primary hue, for section bands that need to separate
    // from white without introducing a second colour.
    secondary: "oklch(0.96 0.015 250)",
    secondaryForeground: "oklch(0.32 0.06 250)",

    /**
     * The yellow from the logo's road, sampled from the mark itself (#f0c000).
     *
     * This was a warm amber chosen before the logo existed, and it was visibly
     * a different colour from the brand — more orange, less golden. Now that
     * there is a real mark, the accent is taken from it rather than guessed
     * alongside it.
     *
     * Used for emphasis only, never for body text: at this lightness it cannot
     * carry small type accessibly, which is why accentForeground is near-black
     * rather than white.
     */
    accent: "oklch(0.82 0.165 88)",
    accentForeground: "oklch(0.22 0.02 88)",

    muted: "oklch(0.97 0.005 250)",
    mutedForeground: "oklch(0.52 0.02 250)",
    card: "oklch(1 0 0)",
    cardForeground: "oklch(0.21 0.03 250)",
    border: "oklch(0.91 0.008 250)",
    input: "oklch(0.91 0.008 250)",
    ring: "oklch(0.42 0.09 250)",

    destructive: "oklch(0.577 0.245 27.325)",
    destructiveForeground: "oklch(0.985 0 0)",

    // The dark bands: hero scrim, footer, and any full-bleed anchor section.
    ink: "oklch(0.24 0.045 250)",
    inkForeground: "oklch(0.98 0 0)",
    inkMuted: "oklch(0.75 0.02 250)",
  },
  radius: "0.625rem",
  // The page is light. Native controls — notably the date input on the
  // enrolment form — must be drawn light to match, or the calendar button
  // renders as a dark glyph on a light field.
  colorScheme: "light",
  fontSans: "plusJakartaSans",
});
