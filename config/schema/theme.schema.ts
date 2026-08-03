import { z } from "zod";

export const themeConfigSchema = z.object({
  colors: z.object({
    background: z.string().min(1),
    foreground: z.string().min(1),
    primary: z.string().min(1),
    primaryForeground: z.string().min(1),
    secondary: z.string().min(1),
    secondaryForeground: z.string().min(1),
    accent: z.string().min(1),
    accentForeground: z.string().min(1),
  }),
  radius: z.string().min(1),
  // next/font/google requires a static import per font (see app/layout.tsx),
  // so this is a closed enum of the fonts actually imported there, not an
  // arbitrary Google Font name.
  fontSans: z.enum(["geist", "plusJakartaSans"]).default("geist"),
});

export type ThemeConfig = z.infer<typeof themeConfigSchema>;
