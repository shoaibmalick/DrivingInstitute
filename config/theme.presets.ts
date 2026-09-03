import { themeConfigSchema, type ThemeConfig } from "./schema/theme.schema";
import { themeConfig } from "./theme.config";

/**
 * The palettes a client can choose between at /dashboard/settings.
 *
 * Only colour varies. Each preset is built by spreading the client's own
 * theme.config.ts and replacing `colors`, so the typeface, type scale, radius,
 * spacing and motion are the brand's in all three — a practice that picks a
 * dark palette should still look like the same practice, and a client who
 * later changes their display font gets it everywhere rather than in one theme
 * out of three.
 *
 * `BRAND` is aliased, not copied. config/theme.config.ts remains the single
 * hand-edited brand file the onboarding checklist points at.
 *
 * The keys are deliberately generic: this file merges into the template and on
 * to the next client, where "BRAND" still means "this client's palette". They
 * must stay in step with the `ThemePreset` enum in prisma/schema.prisma — the
 * test asserts that, since a mismatch would only surface as a runtime lookup
 * miss on whichever preset was renamed.
 */
export const THEME_PRESET_KEYS = ["BRAND", "MIDNIGHT", "HARBOUR"] as const;
export type ThemePresetKey = (typeof THEME_PRESET_KEYS)[number];

function palette(
  name: string,
  colors: ThemeConfig["colors"],
  colorScheme: ThemeConfig["colorScheme"] = "dark",
): ThemeConfig {
  // colorScheme travels with the palette rather than with the brand, because
  // it describes the palette. Midnight is dark and Harbour is light, and a
  // client switching between them must not be left with a date picker that
  // renders white on white.
  return themeConfigSchema.parse({ ...themeConfig, name, colors, colorScheme });
}

/*
 * Midnight — Northline after dark: the logo's own navy and yellow.
 *
 * REPLACES the kit's spruce-and-apricot Midnight, which was written for a
 * restaurant. That palette works, but its mint-green primary sat beside a navy
 * and yellow wordmark in the header and read as two different companies.
 *
 * The two colours here are the two colours in the mark: a navy field deepened
 * far enough to be a night ground (#0C1626 against the logo's #001848), and the
 * road's yellow lifted slightly to #F5C518 to carry small text.
 *
 * `primary` is the yellow rather than a lifted blue, and that is the whole
 * decision. On a dark navy field a blue primary is nearly invisible against its
 * own background; the yellow is what the eye goes to, which is exactly what a
 * call to action wants. It doubles as the section eyebrow at 11.12:1.
 *
 * KNOWN GAP: the logo mark is navy line-art and disappears on this ground. A
 * dark palette needs a reversed mark before it ships. See the note in
 * components/blocks/site-header.tsx.
 *
 * Measured (WCAG 2.1 sRGB) — every pair the pages actually render:
 *   body on background 15.56 · card 14.18 · secondary 13.66 · ink 17.32
 *   muted text on background 9.19 · on card 8.37
 *   eyebrow (primary) on background 11.12 · on card 10.13
 *   button label on primary 10.57 · badge label on accent 12.28
 *   ink muted on ink 8.24
 * Lowest pair is 8.24:1, comfortably clear of AA at 4.5.
 */
const MIDNIGHT: ThemeConfig["colors"] = {
  background: "#0C1626", // navy night — the logo's navy, deepened to a ground
  foreground: "#E9EEF6",
  primary: "#F5C518", // the road's yellow; CTAs and eyebrows
  primaryForeground: "#101B2E",
  secondary: "#14223A", // the banded sections, one step up from the ground
  secondaryForeground: "#E9EEF6",
  accent: "#FFD65A", // a half-step warmer, for the rail and the value badge
  accentForeground: "#141E10",

  muted: "#1A2942",
  mutedForeground: "#A9BAD2",
  card: "#131F33",
  cardForeground: "#E9EEF6",
  border: "#26364F",
  input: "#26364F",
  ring: "#F5C518",
  destructive: "#F09285",
  destructiveForeground: "#2A0906",

  ink: "#060D18", // the deepest step, still the anchor
  inkForeground: "#EDF2FA",
  inkMuted: "#98AAC4",
};

/*
 * Harbour — the clinical blue a dental practice is expected to wear.
 *
 * Same three-band shape as Evergreen (paper 98.1 -> linen 94.3 -> ink 16.0),
 * so the homepage's rhythm transfers unchanged.
 *
 * `primary` is #16607F rather than the more obvious #1B6B8F: that lighter blue
 * measures 4.34:1 on paper and 3.95:1 on linen, both under AA, and `primary`
 * is the section eyebrow and the TeamGrid role line — small text, in the two
 * places it is read most. #1B6B8F survives as `ring`, where the bar is 3:1 for
 * non-text and the brighter blue reads better as a focus halo.
 *
 * Measured:
 *   body on paper 14.12 · linen 12.84 · ink 13.07
 *   deck on paper  6.25 · linen  5.68 · ink  6.79
 *   eyebrow paper  6.65 · linen  6.04 · ink (accent) 6.01
 *   button label 6.65 · error on paper 7.22 · focus ring 5.65
 */
const HARBOUR: ThemeConfig["colors"] = {
  background: "#F7FAFC",
  foreground: "#0F2A3D",
  primary: "#16607F", // NOT #1B6B8F — that fails AA as eyebrow text
  primaryForeground: "#F7FAFC",
  secondary: "#E8F0F5",
  secondaryForeground: "#0F2A3D",
  accent: "#4FB3BF", // teal; decoration and large display only (2.35:1 on paper)
  accentForeground: "#06202E",

  muted: "#DDE8F0",
  mutedForeground: "#4A6072",
  card: "#FFFFFF",
  cardForeground: "#0F2A3D",
  border: "#CFDDE7",
  input: "#CFDDE7",
  ring: "#1B6B8F",
  destructive: "#A32017",
  destructiveForeground: "#F7FAFC",

  ink: "#0F2A3D",
  inkForeground: "#EAF2F7",
  inkMuted: "#9BB3C4",
};

export const themePresets: Record<ThemePresetKey, ThemeConfig> = {
  BRAND: themeConfig,
  MIDNIGHT: palette("Midnight", MIDNIGHT),
  HARBOUR: palette("Harbour", HARBOUR, "light"),
};

/** One preset, reduced to what the picker needs to render a labelled row. */
export type ThemePresetSummary = {
  key: ThemePresetKey;
  name: string;
  /** paper, linen, ink, primary, accent — enough to recognise the palette. */
  swatch: [string, string, string, string, string];
};

/**
 * Serialisable summaries for the admin picker.
 *
 * The picker is a client component, so it must not import `themePresets` — that
 * would pull all three full configs, every type step and every spacing token,
 * into the browser bundle to render fifteen coloured squares.
 */
export function themePresetSummaries(): ThemePresetSummary[] {
  return THEME_PRESET_KEYS.map((key) => {
    const { name, colors } = themePresets[key];
    return {
      key,
      name,
      swatch: [colors.background, colors.secondary, colors.ink, colors.primary, colors.accent],
    };
  });
}
