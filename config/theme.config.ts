import { themeConfigSchema } from "./schema/theme.schema";

export const themeConfig = themeConfigSchema.parse({
  colors: {
    background: "oklch(1 0 0)",
    foreground: "oklch(0.18 0.02 230)",
    primary: "oklch(0.48 0.11 220)",
    primaryForeground: "oklch(0.98 0 0)",
    secondary: "oklch(0.95 0.02 220)",
    secondaryForeground: "oklch(0.3 0.05 220)",
    accent: "oklch(0.74 0.14 70)",
    accentForeground: "oklch(0.2 0 0)",
  },
  radius: "0.75rem",
});
