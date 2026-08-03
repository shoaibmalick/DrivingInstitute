import { featuresConfigSchema } from "./schema/features.schema";

export const featuresConfig = featuresConfigSchema.parse({
  booking: true,
  quoteCalculator: true,
  reviews: false,
  payments: false,
  customerAccounts: false,
  aiChatbot: false,
});
