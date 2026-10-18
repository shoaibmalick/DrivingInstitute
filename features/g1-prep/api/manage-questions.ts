"use server";

import { requireAdmin } from "@/lib/auth-guards";
import { isFeatureEnabled } from "@/lib/features";
import { G1QuestionNotFoundError, g1QuestionService } from "@/server/services/g1QuestionService";
import {
  createQuestionSchema,
  questionIdSchema,
  setQuestionActiveSchema,
  updateQuestionSchema,
} from "../schema/g1-admin.schema";

export type G1QuestionActionResult = { ok: true; message: string } | { ok: false; error: string };

const DISABLED: G1QuestionActionResult = {
  ok: false,
  error: "The G1 practice test is switched off for this site.",
};

const STALE: G1QuestionActionResult = {
  ok: false,
  error: "That question no longer exists — this list is out of date.",
};

/**
 * Shared shape for every action here: admin check first, so an unauthorised
 * caller is refused before anything is parsed; then the feature flag, so a
 * disabled feature is unreachable at the action level and not merely hidden;
 * then validation.
 *
 * No revalidatePath — nothing in this repo is cached (CLAUDE.md), and the
 * list component calls router.refresh().
 */
async function guard(): Promise<G1QuestionActionResult | null> {
  await requireAdmin();
  return isFeatureEnabled("g1TestPrep") ? null : DISABLED;
}

/** The first Zod message is specific enough to show an admin as-is. */
function firstIssue(error: { issues: { message: string }[] }): string {
  return error.issues[0]?.message ?? "Check the question and try again.";
}

export async function createQuestionAction(input: unknown): Promise<G1QuestionActionResult> {
  const refused = await guard();
  if (refused) return refused;

  const parsed = createQuestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  await g1QuestionService.create(parsed.data);
  return { ok: true, message: "Question added. It's on the practice test now." };
}

export async function updateQuestionAction(input: unknown): Promise<G1QuestionActionResult> {
  const refused = await guard();
  if (refused) return refused;

  const parsed = updateQuestionSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstIssue(parsed.error) };

  try {
    await g1QuestionService.update(parsed.data.id, parsed.data.fields);
  } catch (error) {
    if (error instanceof G1QuestionNotFoundError) return STALE;
    throw error;
  }
  return { ok: true, message: "Question saved." };
}

export async function setQuestionActiveAction(input: unknown): Promise<G1QuestionActionResult> {
  const refused = await guard();
  if (refused) return refused;

  const parsed = setQuestionActiveSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That question reference isn't valid." };

  try {
    await g1QuestionService.setActive(parsed.data.id, parsed.data.active);
  } catch (error) {
    if (error instanceof G1QuestionNotFoundError) return STALE;
    throw error;
  }
  return {
    ok: true,
    message: parsed.data.active
      ? "Question shown. Students will see it again."
      : "Question hidden. Students won't see it — you can show it again any time.",
  };
}

export async function deleteQuestionAction(input: unknown): Promise<G1QuestionActionResult> {
  const refused = await guard();
  if (refused) return refused;

  const parsed = questionIdSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "That question reference isn't valid." };

  try {
    await g1QuestionService.remove(parsed.data.id);
  } catch (error) {
    if (error instanceof G1QuestionNotFoundError) return STALE;
    throw error;
  }
  return { ok: true, message: "Question deleted permanently." };
}
