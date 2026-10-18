import { z } from "zod";
import { g1CategorySchema, g1QuestionFieldsSchema } from "@/config/schema/g1-question.schema";
import type { G1QuestionFilters } from "@/server/services/g1QuestionService";

/** What the add form submits. The same rules as the seed file, deliberately. */
export const createQuestionSchema = g1QuestionFieldsSchema;
export type CreateQuestionInput = z.infer<typeof createQuestionSchema>;

const questionId = z.string().min(1).max(64);

export const updateQuestionSchema = z
  .object({ id: questionId, fields: g1QuestionFieldsSchema })
  .strict();
export type UpdateQuestionInput = z.infer<typeof updateQuestionSchema>;

export const setQuestionActiveSchema = z.object({ id: questionId, active: z.boolean() }).strict();

export const questionIdSchema = z.object({ id: questionId }).strict();

const MAX_TERM = 200;

function first(raw: string | string[] | undefined): string | undefined {
  return (Array.isArray(raw) ? raw[0] : raw)?.trim();
}

/**
 * The URL's query string as filters. Forgiving, like parseLeadFilters: a blank
 * or unrecognised value means "no filter", so a bad guess shows more rows,
 * never fewer.
 */
export function parseQuestionFilters(
  params: Record<string, string | string[] | undefined>,
): G1QuestionFilters {
  const filters: G1QuestionFilters = {};

  const category = g1CategorySchema.safeParse(first(params.category)?.toUpperCase());
  if (category.success) filters.category = category.data;

  const status = first(params.status);
  if (status === "active") filters.active = true;
  if (status === "hidden") filters.active = false;

  const search = first(params.q);
  if (search && search.length <= MAX_TERM) filters.search = search;

  return filters;
}

export function hasQuestionFilters(filters: G1QuestionFilters): boolean {
  return Object.keys(filters).length > 0;
}
