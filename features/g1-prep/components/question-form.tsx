"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import {
  G1_MAX_OPTIONS,
  G1_MIN_OPTIONS,
  type G1Category,
  type G1QuestionFields,
} from "@/config/schema/g1-question.schema";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "../api/quiz";

const LETTERS = ["A", "B", "C", "D"];

/** Pads to four slots so the form always shows four answer boxes. */
function slots(options: string[]): string[] {
  return Array.from({ length: G1_MAX_OPTIONS }, (_, index) => options[index] ?? "");
}

/**
 * Add or edit one question.
 *
 * Shows four answer boxes and drops the blank ones on save, so a true/false
 * style question needs no extra controls. The radio beside each box marks the
 * correct one; its index is remapped after the blanks are removed.
 *
 * The server re-validates everything with the same schema the seed file uses —
 * the checks here only save a round trip.
 */
export function QuestionForm({
  initial,
  submitLabel,
  busy,
  onSubmit,
  onCancel,
}: {
  initial?: G1QuestionFields;
  submitLabel: string;
  busy: boolean;
  onSubmit: (fields: G1QuestionFields) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState<G1Category>(initial?.category ?? "RULES");
  const [prompt, setPrompt] = useState(initial?.prompt ?? "");
  const [options, setOptions] = useState<string[]>(slots(initial?.options ?? []));
  const [correctSlot, setCorrectSlot] = useState<number | null>(initial?.correctIndex ?? null);
  const [explanation, setExplanation] = useState(initial?.explanation ?? "");
  const [source, setSource] = useState(initial?.source ?? "");
  const [error, setError] = useState<string | null>(null);

  function submit(event: React.FormEvent) {
    event.preventDefault();

    const filled = options
      .map((text, slot) => ({ text: text.trim(), slot }))
      .filter((option) => option.text.length > 0);

    if (filled.length < G1_MIN_OPTIONS) {
      setError(`Give at least ${G1_MIN_OPTIONS} answer choices.`);
      return;
    }
    const correctIndex = filled.findIndex((option) => option.slot === correctSlot);
    if (correctIndex === -1) {
      setError("Pick which answer is correct (the circle beside it).");
      return;
    }

    setError(null);
    onSubmit({
      category,
      prompt: prompt.trim(),
      options: filled.map((option) => option.text),
      correctIndex,
      explanation: explanation.trim(),
      source: source.trim() || undefined,
    });
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-foreground font-medium">Section</span>
        <select
          value={category}
          onChange={(event) => setCategory(event.target.value as G1Category)}
          className={`${FIELD} sm:max-w-xs`}
        >
          {CATEGORY_ORDER.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-foreground font-medium">Question</span>
        <textarea
          required
          rows={2}
          maxLength={500}
          value={prompt}
          onChange={(event) => setPrompt(event.target.value)}
          className={FIELD}
          placeholder="Describe any sign in words — e.g. “A five-sided yellow-green sign means:”"
        />
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-foreground mb-1 font-medium">
          Answer choices — select the correct one (leave unused boxes blank)
        </legend>
        {options.map((text, slot) => (
          <div key={slot} className="flex items-center gap-2">
            <input
              type="radio"
              name="correct"
              aria-label={`Answer ${LETTERS[slot]} is correct`}
              checked={correctSlot === slot}
              onChange={() => setCorrectSlot(slot)}
              className="accent-primary size-5 shrink-0"
            />
            <span className="text-muted-foreground w-4 shrink-0 font-medium">{LETTERS[slot]}</span>
            <input
              value={text}
              maxLength={200}
              aria-label={`Answer ${LETTERS[slot]}`}
              onChange={(event) =>
                setOptions(options.map((old, i) => (i === slot ? event.target.value : old)))
              }
              className={FIELD}
            />
          </div>
        ))}
      </fieldset>

      <label className="flex flex-col gap-1">
        <span className="text-foreground font-medium">Explanation</span>
        <textarea
          required
          rows={2}
          maxLength={1000}
          value={explanation}
          onChange={(event) => setExplanation(event.target.value)}
          className={FIELD}
          placeholder="Shown to students after they answer."
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-foreground font-medium">Handbook source (optional)</span>
        <input
          value={source}
          maxLength={200}
          onChange={(event) => setSource(event.target.value)}
          className={FIELD}
          placeholder="e.g. MTO Driver's Handbook — Parking along roadways"
        />
      </label>

      {error && <p className="text-destructive">{error}</p>}

      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : submitLabel}
        </Button>
        <Button type="button" variant="ghost" disabled={busy} onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}
