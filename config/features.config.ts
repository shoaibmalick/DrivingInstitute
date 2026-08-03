import { featuresConfigSchema } from "./schema/features.schema";

export const featuresConfig = featuresConfigSchema.parse({
  booking: false,
  quoteCalculator: false,
  reviews: false,
  payments: false,
  customerAccounts: false,
  aiChatbot: false,
});
