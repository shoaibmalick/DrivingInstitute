import type { G1Category } from "@/config/schema/g1-question.schema";

/**
 * Pure quiz logic, kept out of the component so it can be tested without a
 * browser.
 *
 * The exam shape is the commonly described one — 20 sign questions and 20
 * rules questions, at least 16 of 20 right in *each* section. DriveTest only
 * publishes "80% to pass", so the page words this as what most candidates see
 * rather than as an MTO rule.
 */
export const MOCK_SECTION_SIZE = 20;
export const PASS_RATIO = 0.8;

export const CATEGORY_ORDER: readonly G1Category[] = ["SIGNS", "RULES"];

export const CATEGORY_LABELS: Record<G1Category, string> = {
  SIGNS: "Road signs",
  RULES: "Rules of the road",
};

/** What the public page receives. Narrower than the Prisma row. */
export type PublicQuestion = {
  id: string;
  category: G1Category;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
  source: string | null;
};

export type Rng = () => number;

/** Fisher–Yates on a copy. */
export function shuffle<T>(items: readonly T[], rng: Rng = Math.random): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

/**
 * A mock test: up to 20 random questions from each section, signs first.
 *
 * A section with fewer than 20 active questions uses all of them rather than
 * failing — staff can hide questions, and a short test beats no test.
 */
export function drawMockTest<T extends { category: G1Category }>(
  questions: readonly T[],
  rng: Rng = Math.random,
): T[] {
  return CATEGORY_ORDER.flatMap((category) =>
    shuffle(
      questions.filter((question) => question.category === category),
      rng,
    ).slice(0, MOCK_SECTION_SIZE),
  );
}

/** Practice mode: every active question in one section, in random order. */
export function drawPractice<T extends { category: G1Category }>(
  questions: readonly T[],
  category: G1Category,
  rng: Rng = Math.random,
): T[] {
  return shuffle(
    questions.filter((question) => question.category === category),
    rng,
  );
}

export function passMarkFor(total: number): number {
  return Math.ceil(total * PASS_RATIO);
}

export type SectionScore = {
  category: G1Category;
  correct: number;
  total: number;
  passMark: number;
  passed: boolean;
};

export type TestScore = { sections: SectionScore[]; passed: boolean };

/**
 * Score per section. Passing needs the pass mark in every section — 20/20 on
 * signs does not make up for 15/20 on rules, which is the bit people get wrong.
 * An unanswered question counts as wrong.
 */
export function scoreTest(
  questions: readonly Pick<PublicQuestion, "id" | "category" | "correctIndex">[],
  answers: Readonly<Record<string, number>>,
): TestScore {
  const sections = CATEGORY_ORDER.map((category) => {
    const inSection = questions.filter((question) => question.category === category);
    const correct = inSection.filter(
      (question) => answers[question.id] === question.correctIndex,
    ).length;
    const passMark = passMarkFor(inSection.length);
    return {
      category,
      correct,
      total: inSection.length,
      passMark,
      passed: correct >= passMark,
    };
  }).filter((section) => section.total > 0);

  return { sections, passed: sections.length > 0 && sections.every((section) => section.passed) };
}
