import type { CSSProperties } from "react";
import type { ThemeConfig } from "@/config/schema/theme.schema";

// CSSProperties has no index signature for custom properties (--foo); the
// cast is safe because every key below is a literal `--kebab-case` string.
export function themeConfigToCssVars(theme: ThemeConfig): CSSProperties {
  return {
    "--background": theme.colors.background,
    "--foreground": theme.colors.foreground,
    "--primary": theme.colors.primary,
    "--primary-foreground": theme.colors.primaryForeground,
    "--secondary": theme.colors.secondary,
    "--secondary-foreground": theme.colors.secondaryForeground,
    "--accent": theme.colors.accent,
    "--accent-foreground": theme.colors.accentForeground,
    "--radius": theme.radius,
  } as CSSProperties;
}
