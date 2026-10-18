"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CARD_SURFACE } from "@/components/ui/card-surface";
import type { G1Category } from "@/config/schema/g1-question.schema";
import { cn } from "@/lib/utils";
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  MOCK_SECTION_SIZE,
  drawMockTest,
  drawPractice,
  scoreTest,
  type PublicQuestion,
} from "../api/quiz";

type Mode = { kind: "mock" } | { kind: "practice"; category: G1Category };

type Run = {
  mode: Mode;
  questions: PublicQuestion[];
  index: number;
  /** question id → chosen option index */
  answers: Record<string, number>;
  /** Practice only: whether the current question has been checked. */
  checked: boolean;
  finished: boolean;
};

const LETTERS = ["A", "B", "C", "D"];

/**
 * The G1 practice test.
 *
 * Questions are drawn only inside click handlers, never during render, so the
 * server and client render the same menu and Math.random cannot cause a
 * hydration mismatch.
 */
export function G1Quiz({ questions }: { questions: PublicQuestion[] }) {
  const [run, setRun] = useState<Run | null>(null);

  function start(mode: Mode) {
    const drawn =
      mode.kind === "mock" ? drawMockTest(questions) : drawPractice(questions, mode.category);
    setRun({ mode, questions: drawn, index: 0, answers: {}, checked: false, finished: false });
  }

  if (questions.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        The practice questions are being updated. Please check back soon.
      </p>
    );
  }

  if (!run) return <ModePicker questions={questions} onStart={start} />;

  if (run.finished) {
    return <Results run={run} onRetry={() => start(run.mode)} onMenu={() => setRun(null)} />;
  }

  return <QuestionView run={run} setRun={setRun} onQuit={() => setRun(null)} />;
}

function ModePicker({
  questions,
  onStart,
}: {
  questions: PublicQuestion[];
  onStart: (mode: Mode) => void;
}) {
  const counts = Object.fromEntries(
    CATEGORY_ORDER.map((category) => [
      category,
      questions.filter((question) => question.category === category).length,
    ]),
  ) as Record<G1Category, number>;

  const mockTotal = CATEGORY_ORDER.reduce(
    (sum, category) => sum + Math.min(MOCK_SECTION_SIZE, counts[category]),
    0,
  );

  return (
    <ul className="grid gap-6 md:grid-cols-3">
      <li className={cn(CARD_SURFACE, "flex flex-col p-6")}>
        <p className="text-primary/80 text-xs font-semibold tracking-[0.14em] uppercase">
          Exam style
        </p>
        <h3 className="text-foreground mt-2 text-lg font-semibold">Mock G1 test</h3>
        <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
          {mockTotal} random questions — road signs, then rules of the road. You see your score and
          every answer you missed at the end.
        </p>
        <Button size="lg" className="mt-5 self-start" onClick={() => onStart({ kind: "mock" })}>
          Start mock test
        </Button>
      </li>
      {CATEGORY_ORDER.map((category) => (
        <li key={category} className={cn(CARD_SURFACE, "flex flex-col p-6")}>
          <p className="text-primary/80 text-xs font-semibold tracking-[0.14em] uppercase">
            Practice
          </p>
          <h3 className="text-foreground mt-2 text-lg font-semibold">
            {CATEGORY_LABELS[category]}
          </h3>
          <p className="text-muted-foreground mt-2 flex-1 text-sm leading-relaxed">
            All {counts[category]} questions in random order, with the answer and an explanation
            straight after each one. Stop whenever you like.
          </p>
          <Button
            size="lg"
            variant="outline"
            className="mt-5 self-start"
            disabled={counts[category] === 0}
            onClick={() => onStart({ kind: "practice", category })}
          >
            Practise {CATEGORY_LABELS[category].toLowerCase()}
          </Button>
        </li>
      ))}
    </ul>
  );
}

function QuestionView({
  run,
  setRun,
  onQuit,
}: {
  run: Run;
  setRun: (run: Run) => void;
  onQuit: () => void;
}) {
  const question = run.questions[run.index];
  const chosen = run.answers[question.id];
  const isMock = run.mode.kind === "mock";
  const isLast = run.index === run.questions.length - 1;
  const headingRef = useRef<HTMLHeadingElement>(null);

  // Move focus to the new question so keyboard and screen-reader users are not
  // left on a button that has just changed meaning. Skipped for the very first
  // question so starting a test doesn't jump the page.
  useEffect(() => {
    if (run.index > 0) headingRef.current?.focus();
  }, [run.index]);

  // Only checked questions count, so choosing an option doesn't move the score
  // before the student has committed to it.
  const practiceAnswered = run.checked ? run.index + 1 : run.index;
  const practiceCorrect = run.questions
    .slice(0, practiceAnswered)
    .filter((q) => run.answers[q.id] === q.correctIndex).length;

  function choose(optionIndex: number) {
    if (run.checked) return;
    setRun({ ...run, answers: { ...run.answers, [question.id]: optionIndex } });
  }

  function next() {
    if (isLast) setRun({ ...run, finished: true });
    else setRun({ ...run, index: run.index + 1, checked: false });
  }

  const sectionLabel = CATEGORY_LABELS[question.category];
  const revealed = !isMock && run.checked;
  const correct = chosen === question.correctIndex;

  return (
    <div className={"border-border bg-card rounded-xl border p-6 sm:p-8"}>
      <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-sm">
        <p>
          Question {run.index + 1} of {run.questions.length} · {sectionLabel}
        </p>
        {!isMock && (
          <p>
            {practiceCorrect} of {practiceAnswered} correct
          </p>
        )}
      </div>
      <div
        className="bg-secondary mt-3 h-1.5 overflow-hidden rounded-full"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={1}
        aria-valuemax={run.questions.length}
        aria-valuenow={run.index + 1}
      >
        <div
          className="bg-primary h-full transition-all duration-300"
          style={{ width: `${((run.index + 1) / run.questions.length) * 100}%` }}
        />
      </div>

      <fieldset className="mt-6">
        <legend className="contents">
          <h3
            ref={headingRef}
            tabIndex={-1}
            className="text-foreground text-lg leading-snug font-semibold outline-none sm:text-xl"
          >
            {question.prompt}
          </h3>
        </legend>

        <div className="mt-5 flex flex-col gap-3">
          {question.options.map((option, optionIndex) => {
            const selected = chosen === optionIndex;
            const isAnswer = optionIndex === question.correctIndex;
            return (
              <label
                key={optionIndex}
                className={cn(
                  "border-border flex min-h-11 cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition-colors sm:text-base",
                  !revealed && "hover:border-primary/45",
                  selected && !revealed && "border-primary bg-primary/5",
                  revealed && isAnswer && "border-primary bg-primary/10",
                  revealed && selected && !isAnswer && "border-destructive bg-destructive/10",
                  revealed && "cursor-default",
                )}
              >
                <input
                  type="radio"
                  name={`g1-${question.id}`}
                  className="accent-primary mt-1 size-4 shrink-0"
                  checked={selected}
                  disabled={revealed}
                  onChange={() => choose(optionIndex)}
                />
                <span className="text-foreground">
                  <span className="text-muted-foreground mr-1 font-medium">
                    {LETTERS[optionIndex]}.
                  </span>
                  {option}
                  {revealed && isAnswer && (
                    <span className="text-primary ml-2 font-semibold">Correct answer</span>
                  )}
                  {revealed && selected && !isAnswer && (
                    <span className="text-destructive ml-2 font-semibold">Your answer</span>
                  )}
                </span>
              </label>
            );
          })}
        </div>
      </fieldset>

      <div aria-live="polite">
        {revealed && (
          <div className="bg-secondary mt-5 rounded-lg p-4 text-sm leading-relaxed">
            <p className={cn("font-semibold", correct ? "text-primary" : "text-destructive")}>
              {correct ? "Correct." : "Not quite."}
            </p>
            <p className="text-foreground mt-1">{question.explanation}</p>
            {question.source && (
              <p className="text-muted-foreground mt-2 text-xs">Source: {question.source}</p>
            )}
          </div>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {isMock && run.index > 0 && (
          <Button
            variant="outline"
            size="lg"
            onClick={() => setRun({ ...run, index: run.index - 1 })}
          >
            Previous
          </Button>
        )}
        {!isMock && !run.checked ? (
          <Button
            size="lg"
            disabled={chosen === undefined}
            onClick={() => setRun({ ...run, checked: true })}
          >
            Check answer
          </Button>
        ) : (
          <Button size="lg" disabled={isMock && chosen === undefined} onClick={next}>
            {isLast ? (isMock ? "Finish and see results" : "See summary") : "Next question"}
          </Button>
        )}
        {!isMock && run.index > 0 && (
          <Button
            variant="ghost"
            size="lg"
            onClick={() => {
              // An option picked but never checked wasn't really answered.
              const answers = { ...run.answers };
              if (!run.checked) delete answers[question.id];
              setRun({ ...run, answers, finished: true });
            }}
          >
            End practice
          </Button>
        )}
        <Button variant="ghost" size="lg" className="ml-auto" onClick={onQuit}>
          Quit
        </Button>
      </div>
    </div>
  );
}

function Results({ run, onRetry, onMenu }: { run: Run; onRetry: () => void; onMenu: () => void }) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => headingRef.current?.focus(), []);

  const isMock = run.mode.kind === "mock";
  // Practice can end early, so it is scored only on what was answered.
  const attempted = isMock
    ? run.questions
    : run.questions.filter((question) => run.answers[question.id] !== undefined);
  const score = scoreTest(attempted, run.answers);
  const missed = attempted.filter((question) => run.answers[question.id] !== question.correctIndex);
  const correctTotal = attempted.length - missed.length;

  return (
    <div className="flex flex-col gap-6">
      <div className={"border-border bg-card rounded-xl border p-6 sm:p-8"}>
        <h3
          ref={headingRef}
          tabIndex={-1}
          className="text-foreground text-2xl font-semibold tracking-tight outline-none"
        >
          {isMock
            ? score.passed
              ? "You passed this mock test"
              : "Not a pass this time"
            : "Practice summary"}
        </h3>
        <p className="text-muted-foreground mt-2 text-sm">
          {correctTotal} of {attempted.length} correct overall.
          {isMock &&
            " To pass, you need at least 80% in each section — a strong score in one section can't make up for the other."}
        </p>

        {isMock && (
          <ul className="mt-6 grid gap-4 sm:grid-cols-2">
            {score.sections.map((section) => (
              <li key={section.category} className="border-border rounded-lg border p-4">
                <p className="text-muted-foreground text-sm">{CATEGORY_LABELS[section.category]}</p>
                <p className="text-foreground mt-1 text-3xl font-semibold">
                  {section.correct}
                  <span className="text-muted-foreground text-lg font-normal">
                    {" "}
                    / {section.total}
                  </span>
                </p>
                <p
                  className={cn(
                    "mt-1 text-sm font-semibold",
                    section.passed ? "text-primary" : "text-destructive",
                  )}
                >
                  {section.passed ? "Pass" : `Below the pass mark of ${section.passMark}`}
                </p>
              </li>
            ))}
          </ul>
        )}

        <div className="mt-6 flex flex-wrap gap-3">
          <Button size="lg" onClick={onRetry}>
            {isMock ? "Take another mock test" : "Practise again"}
          </Button>
          <Button size="lg" variant="outline" onClick={onMenu}>
            Back to all tests
          </Button>
        </div>
      </div>

      {missed.length > 0 && (
        <div>
          <h3 className="text-foreground text-lg font-semibold">
            Review the {missed.length} you missed
          </h3>
          <ol className="mt-4 flex flex-col gap-4">
            {missed.map((question) => {
              const answer = run.answers[question.id];
              return (
                <li
                  key={question.id}
                  className="border-border bg-card rounded-lg border p-4 text-sm"
                >
                  <p className="text-foreground font-medium">{question.prompt}</p>
                  <p className="text-destructive mt-2">
                    Your answer: {answer === undefined ? "not answered" : question.options[answer]}
                  </p>
                  <p className="text-primary mt-1 font-medium">
                    Correct answer: {question.options[question.correctIndex]}
                  </p>
                  <p className="text-muted-foreground mt-2 leading-relaxed">
                    {question.explanation}
                  </p>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
