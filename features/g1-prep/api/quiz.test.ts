import { describe, expect, it } from "vitest";
import type { G1Category } from "@/config/schema/g1-question.schema";
import { drawMockTest, drawPractice, passMarkFor, scoreTest, shuffle } from "./quiz";

function bank(signs: number, rules: number) {
  const make = (category: G1Category, count: number) =>
    Array.from({ length: count }, (_, i) => ({
      id: `${category}-${i}`,
      category,
      correctIndex: 0,
    }));
  return [...make("SIGNS", signs), ...make("RULES", rules)];
}

/** A deterministic generator so the shuffles are reproducible. */
function seeded(seed: number) {
  let state = seed;
  return () => {
    state = (state * 1103515245 + 12345) % 2 ** 31;
    return state / 2 ** 31;
  };
}

function answerAll(questions: { id: string }[], rightCount: number) {
  return Object.fromEntries(questions.map((q, i) => [q.id, i < rightCount ? 0 : 1]));
}

describe("shuffle", () => {
  it("keeps every item exactly once and leaves the input alone", () => {
    const input = [1, 2, 3, 4, 5, 6];
    const output = shuffle(input, seeded(7));
    expect([...output].sort()).toEqual(input);
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
  });
});

describe("drawMockTest", () => {
  it("draws 20 signs then 20 rules, with no repeats", () => {
    const drawn = drawMockTest(bank(60, 62), seeded(1));

    expect(drawn).toHaveLength(40);
    expect(drawn.slice(0, 20).every((q) => q.category === "SIGNS")).toBe(true);
    expect(drawn.slice(20).every((q) => q.category === "RULES")).toBe(true);
    expect(new Set(drawn.map((q) => q.id)).size).toBe(40);
  });

  it("uses every question in a section that has fewer than 20", () => {
    const drawn = drawMockTest(bank(5, 30), seeded(2));
    expect(drawn.filter((q) => q.category === "SIGNS")).toHaveLength(5);
    expect(drawn.filter((q) => q.category === "RULES")).toHaveLength(20);
  });

  it("draws a different selection on a different run", () => {
    const a = drawMockTest(bank(60, 60), seeded(3)).map((q) => q.id);
    const b = drawMockTest(bank(60, 60), seeded(4)).map((q) => q.id);
    expect(a).not.toEqual(b);
  });
});

describe("drawPractice", () => {
  it("returns every question in the chosen section only", () => {
    const drawn = drawPractice(bank(10, 12), "RULES", seeded(5));
    expect(drawn).toHaveLength(12);
    expect(drawn.every((q) => q.category === "RULES")).toBe(true);
  });
});

describe("scoreTest", () => {
  const test = drawMockTest(bank(20, 20), seeded(6));
  const signs = test.filter((q) => q.category === "SIGNS");
  const rules = test.filter((q) => q.category === "RULES");

  it("passes at exactly 16 of 20 in each section", () => {
    const score = scoreTest(test, { ...answerAll(signs, 16), ...answerAll(rules, 16) });
    expect(score.passed).toBe(true);
    expect(score.sections.map((s) => s.correct)).toEqual([16, 16]);
  });

  it("fails when one section is short, however good the other is", () => {
    const score = scoreTest(test, { ...answerAll(signs, 20), ...answerAll(rules, 15) });
    expect(score.passed).toBe(false);
    expect(score.sections.find((s) => s.category === "RULES")?.passed).toBe(false);
  });

  it("counts an unanswered question as wrong", () => {
    const answers = { ...answerAll(signs, 20), ...answerAll(rules, 20) };
    delete answers[rules[0].id];
    expect(scoreTest(test, answers).sections[1].correct).toBe(19);
  });

  it("does not pass an empty test", () => {
    expect(scoreTest([], {}).passed).toBe(false);
  });

  it("scales the pass mark to a short section", () => {
    expect(passMarkFor(20)).toBe(16);
    expect(passMarkFor(5)).toBe(4);
  });
});
