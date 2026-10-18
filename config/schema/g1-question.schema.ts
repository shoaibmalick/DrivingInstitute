import { z } from "zod";

export const g1CategorySchema = z.enum(["SIGNS", "RULES"]);
export type G1Category = z.infer<typeof g1CategorySchema>;

export const G1_MIN_OPTIONS = 2;
export const G1_MAX_OPTIONS = 4;

/**
 * One practice question, as both the seed file and the admin editor describe it.
 *
 * Text only, deliberately: sign questions describe the sign in words ("an
 * eight-sided red sign") rather than showing it, so there is no image to
 * upload, store or describe for a screen reader.
 */
export const g1QuestionFieldsSchema = z
  .object({
    category: g1CategorySchema,
    prompt: z.string().trim().min(10, "Write the question out in full.").max(500),
    options: z
      .array(z.string().trim().min(1, "An answer choice can't be blank.").max(200))
      .min(G1_MIN_OPTIONS, `Give at least ${G1_MIN_OPTIONS} answer choices.`)
      .max(G1_MAX_OPTIONS, `Give at most ${G1_MAX_OPTIONS} answer choices.`),
    correctIndex: z.number().int().min(0),
    explanation: z.string().trim().min(1, "Explain the answer.").max(1000),
    /** The MTO Driver's Handbook section the answer comes from. */
    source: z.string().trim().max(200).optional(),
  })
  .superRefine((question, ctx) => {
    if (question.correctIndex >= question.options.length) {
      ctx.addIssue({
        code: "custom",
        path: ["correctIndex"],
        message: "Pick which answer is correct.",
      });
    }

    // Two identical choices make the question unanswerable when one of them
    // is the right one, and pointless when neither is.
    const seen = new Set<string>();
    question.options.forEach((option, index) => {
      const key = option.toLowerCase();
      if (seen.has(key)) {
        ctx.addIssue({
          code: "custom",
          path: ["options", index],
          message: "Two answer choices say the same thing.",
        });
      }
      seen.add(key);
    });
  });

export type G1QuestionFields = z.infer<typeof g1QuestionFieldsSchema>;

/** A seed question also carries the stable key it is stored under. */
export const g1SeedQuestionSchema = z
  .object({ seedKey: z.string().regex(/^(signs|rules)-\d{3}$/) })
  .and(g1QuestionFieldsSchema);

export type G1SeedQuestion = z.infer<typeof g1SeedQuestionSchema>;

export const g1SeedBankSchema = z.array(g1SeedQuestionSchema).superRefine((bank, ctx) => {
  const keys = new Set<string>();
  bank.forEach((question, index) => {
    if (keys.has(question.seedKey)) {
      ctx.addIssue({ code: "custom", path: [index, "seedKey"], message: "Duplicate seedKey" });
    }
    keys.add(question.seedKey);
    if (!question.seedKey.startsWith(question.category.toLowerCase())) {
      ctx.addIssue({
        code: "custom",
        path: [index, "seedKey"],
        message: "seedKey prefix must match category",
      });
    }
  });
});
