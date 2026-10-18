import { g1SeedQuestions } from "@/config/content/g1-questions";
import type { G1QuestionFields } from "@/config/schema/g1-question.schema";
import type { Prisma } from "@/generated/prisma/client";
import type { G1Category } from "@/generated/prisma/enums";
import { prisma } from "@/lib/prisma";
import { siteSettingsService } from "./siteSettingsService";

export class G1QuestionNotFoundError extends Error {
  constructor(id: string) {
    super(`G1 question ${id} not found`);
    this.name = "G1QuestionNotFoundError";
  }
}

export type G1QuestionFilters = {
  category?: G1Category;
  active?: boolean;
  /** Matched case-insensitively against the prompt, the answers and the explanation. */
  search?: string;
};

/** The admin list is capped like the lead list; filters run in the query. */
export const G1_ADMIN_PAGE_SIZE = 200;

// Signs then rules, then in seed order (seedKey sorts as signs-001…), with
// admin-added questions (null seedKey) after the seeded ones of their category.
const ORDER: Prisma.G1QuestionOrderByWithRelationInput[] = [
  { category: "asc" },
  { seedKey: { sort: "asc", nulls: "last" } },
  { createdAt: "asc" },
  { id: "asc" },
];

function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2002";
}

function isRecordNotFound(error: unknown): boolean {
  return typeof error === "object" && error !== null && "code" in error && error.code === "P2025";
}

/**
 * Seed the bank from config/content/g1-questions.ts if it has never been seeded.
 *
 * Same shape as teamService.listTeam, for the same reasons: the marker on
 * SiteSettings separates "never initialised" from "staff deleted everything",
 * and the unique seedKey makes concurrent cold reads collapse into one copy.
 */
async function ensureSeeded(): Promise<void> {
  if ((await prisma.g1Question.count()) > 0) return;

  const settings = await siteSettingsService.getSettings();
  if (settings.g1QuestionsSeededAt) return;

  try {
    await prisma.$transaction(async (tx) => {
      await tx.g1Question.createMany({
        data: g1SeedQuestions.map((question) => ({
          seedKey: question.seedKey,
          category: question.category,
          prompt: question.prompt,
          options: question.options,
          correctIndex: question.correctIndex,
          explanation: question.explanation,
          source: question.source ?? null,
        })),
        skipDuplicates: true,
      });

      // updateMany, not upsert: getSettings above has materialised the row.
      await tx.siteSettings.updateMany({
        where: { id: 1 },
        data: { g1QuestionsSeededAt: new Date() },
      });
    });
  } catch (error) {
    // Another request seeded first. Its rows are the ones we wanted anyway.
    if (!isUniqueViolation(error)) throw error;
  }
}

function buildWhere(filters: G1QuestionFilters): Prisma.G1QuestionWhereInput {
  const where: Prisma.G1QuestionWhereInput = {};
  if (filters.category) where.category = filters.category;
  if (filters.active !== undefined) where.active = filters.active;
  if (filters.search) {
    const contains = { contains: filters.search, mode: "insensitive" as const };
    where.OR = [
      { prompt: contains },
      { explanation: contains },
      // Array columns cannot be ILIKE'd; an exact-choice match still helps
      // when an admin pastes an answer in.
      { options: { has: filters.search } },
    ];
  }
  return where;
}

/** Every question a student can be shown. */
async function listActive() {
  await ensureSeeded();
  return prisma.g1Question.findMany({ where: { active: true }, orderBy: ORDER });
}

/**
 * The admin view: filtered in the query, never over fetched rows, so a search
 * finds a question beyond the page cap. `total` is every question, `matching`
 * the filtered count.
 */
async function listForAdmin(filters: G1QuestionFilters = {}, limit: number = G1_ADMIN_PAGE_SIZE) {
  await ensureSeeded();
  const where = buildWhere(filters);
  const [questions, matching, total] = await Promise.all([
    prisma.g1Question.findMany({ where, orderBy: ORDER, take: limit }),
    prisma.g1Question.count({ where }),
    prisma.g1Question.count(),
  ]);
  return { questions, matching, total };
}

/** Columns named one by one, never `data: input`. */
function columns(fields: G1QuestionFields) {
  return {
    category: fields.category,
    prompt: fields.prompt,
    options: fields.options,
    correctIndex: fields.correctIndex,
    explanation: fields.explanation,
    source: fields.source || null,
  };
}

async function create(fields: G1QuestionFields) {
  // Seed first: adding a question to a never-read bank would otherwise make
  // the count non-zero and silently skip the starter questions forever.
  await ensureSeeded();
  return prisma.g1Question.create({ data: columns(fields) });
}

async function update(id: string, fields: G1QuestionFields) {
  try {
    return await prisma.g1Question.update({ where: { id }, data: columns(fields) });
  } catch (error) {
    if (isRecordNotFound(error)) throw new G1QuestionNotFoundError(id);
    throw error;
  }
}

async function setActive(id: string, active: boolean) {
  try {
    return await prisma.g1Question.update({ where: { id }, data: { active } });
  } catch (error) {
    if (isRecordNotFound(error)) throw new G1QuestionNotFoundError(id);
    throw error;
  }
}

async function remove(id: string) {
  try {
    await prisma.g1Question.delete({ where: { id } });
  } catch (error) {
    if (isRecordNotFound(error)) throw new G1QuestionNotFoundError(id);
    throw error;
  }
}

export const g1QuestionService = {
  listActive,
  listForAdmin,
  create,
  update,
  setActive,
  remove,
};
