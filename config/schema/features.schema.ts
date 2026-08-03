import { z } from "zod";

export const featuresConfigSchema = z.object({
  booking: z.boolean(),
  quoteCalculator: z.boolean(),
  reviews: z.boolean(),
  payments: z.boolean(),
  customerAccounts: z.boolean(),
  aiChatbot: z.boolean(),
});

export type FeaturesConfig = z.infer<typeof featuresConfigSchema>;
export type FeatureFlag = keyof FeaturesConfig;
