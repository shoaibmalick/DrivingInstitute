"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import type { G1QuestionFields } from "@/config/schema/g1-question.schema";
import { cn } from "@/lib/utils";
import {
  createQuestionAction,
  deleteQuestionAction,
  setQuestionActiveAction,
  updateQuestionAction,
  type G1QuestionActionResult,
} from "../api/manage-questions";
import { CATEGORY_LABELS } from "../api/quiz";
import { QuestionForm } from "./question-form";

export type QuestionRow = G1QuestionFields & { id: string; active: boolean };

const LETTERS = ["A", "B", "C", "D"];

/**
 * The question bank editor: add, edit, hide/show and delete.
 *
 * Follows the dashboard list conventions in CLAUDE.md — the status line and
 * empty state live here (never behind an early return), every piece of
 * row-scoped state is cleared in the transition's final step, and delete is a
 * two-click inline confirm with the confirm button to the right.
 */
export function QuestionAdminList({
  questions,
  emptyMessage,
}: {
  questions: QuestionRow[];
  emptyMessage: string;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<G1QuestionActionResult | null>(null);
  const [acting, setActing] = useState<{ id: string; verb: string } | null>(null);
  const [adding, setAdding] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

  function run(
    id: string,
    verb: string,
    action: () => Promise<G1QuestionActionResult>,
    onSuccess?: () => void,
  ) {
    setResult(null);
    setActing({ id, verb });

    startTransition(async () => {
      const outcome = await action();
      setResult(outcome);
      // Refresh on failure too — the commonest failure is a stale list.
      router.refresh();

      // A failed save keeps its form open so the admin's typing isn't lost.
      if (outcome.ok) onSuccess?.();
      setActing(null);
      setConfirmingDeleteId(null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="sr-only">
        {result ? (result.ok ? result.message : result.error) : ""}
      </p>
      {result && (
        <p
          aria-hidden="true"
          className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
        >
          {result.ok ? result.message : result.error}
        </p>
      )}

      {adding ? (
        <div className="border-border rounded-lg border p-4">
          <h2 className="text-foreground mb-4 font-semibold">Add a question</h2>
          <QuestionForm
            submitLabel="Add question"
            busy={pending && acting?.id === "new"}
            onCancel={() => setAdding(false)}
            onSubmit={(fields) =>
              run(
                "new",
                "Adding…",
                () => createQuestionAction(fields),
                () => setAdding(false),
              )
            }
          />
        </div>
      ) : (
        <div>
          <Button onClick={() => setAdding(true)} disabled={pending}>
            Add a question
          </Button>
        </div>
      )}

      {questions.length === 0 && <p className="text-muted-foreground text-sm">{emptyMessage}</p>}

      {questions.map((question) => {
        const busy = acting?.id === question.id;
        const label = (idle: string, verb: string) => (busy && acting?.verb === verb ? verb : idle);

        if (editingId === question.id) {
          return (
            <div key={question.id} className="border-primary/45 rounded-lg border p-4">
              <QuestionForm
                initial={question}
                submitLabel="Save question"
                busy={pending && busy}
                onCancel={() => setEditingId(null)}
                onSubmit={(fields) =>
                  run(
                    question.id,
                    "Saving…",
                    () => updateQuestionAction({ id: question.id, fields }),
                    () => setEditingId(null),
                  )
                }
              />
            </div>
          );
        }

        return (
          <div
            key={question.id}
            className={cn(
              "border-border flex flex-col gap-3 rounded-lg border p-4 text-sm sm:flex-row sm:items-start sm:justify-between",
              !question.active && "bg-muted/40",
            )}
          >
            <div className="flex min-w-0 flex-col gap-2">
              <p className="text-muted-foreground text-xs font-medium tracking-wide uppercase">
                {CATEGORY_LABELS[question.category]}
                {!question.active && " · Hidden from students"}
              </p>
              <p className="text-foreground font-medium">{question.prompt}</p>
              <ol className="flex flex-col gap-0.5">
                {question.options.map((option, index) => (
                  <li
                    key={index}
                    className={
                      index === question.correctIndex
                        ? "text-primary font-medium"
                        : "text-muted-foreground"
                    }
                  >
                    {LETTERS[index]}. {option}
                    {index === question.correctIndex && " ✓ correct"}
                  </li>
                ))}
              </ol>
              <p className="text-muted-foreground">{question.explanation}</p>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {confirmingDeleteId === question.id ? (
                <>
                  <span className="text-muted-foreground">Delete permanently?</span>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => setConfirmingDeleteId(null)}
                  >
                    Cancel
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      run(question.id, "Deleting…", () => deleteQuestionAction({ id: question.id }))
                    }
                  >
                    {label("Yes, delete", "Deleting…")}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() => {
                      setResult(null);
                      setEditingId(question.id);
                    }}
                  >
                    Edit
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={pending}
                    onClick={() =>
                      run(question.id, question.active ? "Hiding…" : "Showing…", () =>
                        setQuestionActiveAction({ id: question.id, active: !question.active }),
                      )
                    }
                  >
                    {question.active ? label("Hide", "Hiding…") : label("Show", "Showing…")}
                  </Button>
                  <Button
                    variant="destructive"
                    size="sm"
                    disabled={pending}
                    onClick={() => setConfirmingDeleteId(question.id)}
                  >
                    Delete
                  </Button>
                </>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
