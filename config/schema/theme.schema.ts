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
});

export type ThemeConfig = z.infer<typeof themeConfigSchema>;
