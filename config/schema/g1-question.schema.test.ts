import { describe, expect, it } from "vitest";
import { g1SeedQuestions } from "../content/g1-questions";
import { g1QuestionFieldsSchema, g1SeedBankSchema } from "./g1-question.schema";

const valid = {
  category: "RULES" as const,
  prompt: "What is the default speed limit in a town?",
  options: ["40 km/h", "50 km/h", "80 km/h"],
  correctIndex: 1,
  explanation: "50 km/h unless posted.",
};

describe("g1QuestionFieldsSchema", () => {
  it("accepts a well-formed question", () => {
    expect(g1QuestionFieldsSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects a correctIndex past the last option", () => {
    const result = g1QuestionFieldsSchema.safeParse({ ...valid, correctIndex: 3 });
    expect(result.success).toBe(false);
  });

  it("rejects duplicate answer choices, ignoring case", () => {
    const result = g1QuestionFieldsSchema.safeParse({
      ...valid,
      options: ["50 km/h", "50 KM/H"],
      correctIndex: 0,
    });
    expect(result.success).toBe(false);
  });

  it("rejects a blank answer choice", () => {
    const result = g1QuestionFieldsSchema.safeParse({ ...valid, options: ["50 km/h", "  "] });
    expect(result.success).toBe(false);
  });

  it("rejects one answer choice, and five", () => {
    expect(
      g1QuestionFieldsSchema.safeParse({ ...valid, options: ["only"], correctIndex: 0 }).success,
    ).toBe(false);
    expect(
      g1QuestionFieldsSchema.safeParse({ ...valid, options: ["a", "b", "c", "d", "e"] }).success,
    ).toBe(false);
  });
});

describe("g1SeedBankSchema", () => {
  it("rejects a duplicated seedKey", () => {
    const question = { ...valid, seedKey: "rules-001" };
    expect(g1SeedBankSchema.safeParse([question, question]).success).toBe(false);
  });

  it("rejects a seedKey whose prefix disagrees with its category", () => {
    expect(g1SeedBankSchema.safeParse([{ ...valid, seedKey: "signs-001" }]).success).toBe(false);
  });
});

/**
 * Relationships, not values: another driving client's bank would hold
 * different questions, so this only asserts the bank is usable.
 */
describe("the seed bank", () => {
  it("has enough questions in each section for a full mock test", () => {
    for (const category of ["SIGNS", "RULES"] as const) {
      expect(g1SeedQuestions.filter((q) => q.category === category).length).toBeGreaterThanOrEqual(
        20,
      );
    }
  });

  it("cites a handbook source for every question", () => {
    expect(g1SeedQuestions.every((q) => q.source && q.source.length > 0)).toBe(true);
  });

  it("does not put every right answer in the same position", () => {
    const positions = new Set(g1SeedQuestions.map((q) => q.correctIndex));
    expect(positions.size).toBeGreaterThan(2);
  });
});
