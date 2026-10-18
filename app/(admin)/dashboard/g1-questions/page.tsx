import { notFound } from "next/navigation";
import {
  QuestionAdminList,
  QuestionFiltersForm,
  hasQuestionFilters,
  listQuestionsForAdmin,
  parseQuestionFilters,
  type QuestionRow,
} from "@/features/g1-prep";
import { requireAdmin } from "@/lib/auth-guards";
import { isFeatureEnabled } from "@/lib/features";

export const dynamic = "force-dynamic";

/** Always rendered, so a filter that matches nothing still says so. */
function summarise(shown: number, matching: number, total: number, filtered: boolean): string {
  const noun = (n: number) => (n === 1 ? "question" : "questions");
  if (!filtered) {
    return matching > shown
      ? `Showing ${shown} of ${total} ${noun(total)}.`
      : `${total} ${noun(total)} in the bank.`;
  }
  if (matching > shown) return `Showing ${shown} of ${matching} matching (${total} in total).`;
  return `${matching} of ${total} ${noun(total)} match these filters.`;
}

export default async function G1QuestionsPage({
  searchParams,
}: {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  // The layout checks too; this page does not rely on it (see the leads page).
  await requireAdmin();
  if (!isFeatureEnabled("g1TestPrep")) notFound();

  const params = await searchParams;
  const filters = parseQuestionFilters(params);
  const filtered = hasQuestionFilters(filters);

  const { questions, matching, total } = await listQuestionsForAdmin(filters);

  const rows: QuestionRow[] = questions.map((question) => ({
    id: question.id,
    active: question.active,
    category: question.category,
    prompt: question.prompt,
    options: question.options,
    correctIndex: question.correctIndex,
    explanation: question.explanation,
    source: question.source ?? undefined,
  }));

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">
          G1 practice questions
        </h1>
        <p className="text-muted-foreground mt-1 text-sm">
          The questions students see on the{" "}
          <a href="/g1-practice-test" className="underline underline-offset-4">
            G1 practice test
          </a>
          . Changes show up on the website straight away. Hide a question to take it off the test
          without losing it.
        </p>
      </div>

      <QuestionFiltersForm active={filters} />

      <p className="text-muted-foreground text-sm">
        {summarise(rows.length, matching, total, filtered)}
      </p>

      <QuestionAdminList
        questions={rows}
        emptyMessage={
          filtered ? "No questions match these filters." : "The question bank is empty."
        }
      />
    </div>
  );
}
