import { connection } from "next/server";
import { g1SeedQuestions } from "@/config/content/g1-questions";
import { requireAdmin } from "@/lib/auth-guards";
import { g1QuestionService, type G1QuestionFilters } from "@/server/services/g1QuestionService";
import type { PublicQuestion } from "./quiz";

/**
 * Every active question, for the public practice test.
 *
 * `connection()` so the page is rendered per request and an edit made in the
 * dashboard shows up on the next visit.
 *
 * Falls back to the seed file when the database is unreachable — the same
 * questions the table would have been seeded with — so the page still works
 * rather than failing.
 *
 * The answer key goes to the browser with the questions. That is deliberate:
 * this is a free study tool, marked instantly, and there is nothing to protect
 * by grading on the server.
 */
export async function listPublicQuestions(): Promise<PublicQuestion[]> {
  await connection();

  try {
    const rows = await g1QuestionService.listActive();
    return rows.map((row) => ({
      id: row.id,
      category: row.category,
      prompt: row.prompt,
      options: row.options,
      correctIndex: row.correctIndex,
      explanation: row.explanation,
      source: row.source,
    }));
  } catch (error) {
    console.error("[g1-prep] could not read the question bank; falling back to config", error);
    return g1SeedQuestions.map((question) => ({
      id: question.seedKey,
      category: question.category,
      prompt: question.prompt,
      options: question.options,
      correctIndex: question.correctIndex,
      explanation: question.explanation,
      source: question.source ?? null,
    }));
  }
}

/**
 * The dashboard view, hidden questions included. Guarded even though it only
 * reads, because it is exported from the barrel and so reachable from anywhere.
 */
export async function listQuestionsForAdmin(filters: G1QuestionFilters = {}) {
  await requireAdmin();

  return g1QuestionService.listForAdmin(filters);
}
