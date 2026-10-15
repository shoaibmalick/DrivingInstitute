"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import type { BusinessHours } from "@/config/schema/site.schema";
import { dayName, groupOpeningHours } from "@/lib/hours";
import { cn } from "@/lib/utils";

import { resetOpeningHoursAction, saveOpeningHoursAction } from "../api/save-opening-hours";
import type { SiteSettingsActionResult } from "../api/set-theme-preset";

const WEEK = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
type Day = (typeof WEEK)[number];

/** One row of the draft. Times stay set while a day is closed, so reopening restores them. */
type Row = { day: Day; open: boolean; opens: string; closes: string };

type Props = {
  /** The saved week, or null when the site is using the configured hours. */
  stored: BusinessHours[] | null;
  /** The week in config/site.config.ts: the starting point, and what Restore goes back to. */
  fallback: BusinessHours[];
};

const DEFAULT_OPENS = "09:00";
const DEFAULT_CLOSES = "17:00";

function toRows(week: BusinessHours[]): Row[] {
  return WEEK.map((day) => {
    const entry = week.find((h) => h.day === day);
    const open = Boolean(entry?.opens && entry?.closes);
    return {
      day,
      open,
      opens: entry?.opens ?? DEFAULT_OPENS,
      closes: entry?.closes ?? DEFAULT_CLOSES,
    };
  });
}

function toWeek(rows: Row[]): BusinessHours[] {
  return rows.map((row) =>
    row.open
      ? { day: row.day, opens: row.opens, closes: row.closes }
      : { day: row.day, opens: null, closes: null },
  );
}

/** What is wrong with a row, if anything. The server checks the same rules. */
function rowError(row: Row): string | null {
  if (!row.open) return null;
  if (!row.opens || !row.closes) return "Choose both a start and a finish time.";
  if (row.closes <= row.opens) return "The finish time must be after the start time.";
  return null;
}

/**
 * The business's opening days and hours, on their own card.
 *
 * Built for an owner changing their week from a phone: each day
 * is one row with an Open/Closed switch and two time pickers (the browser's
 * own, which show AM/PM and need no typing), plus a preview rendered by the
 * same function a client's contact page uses (`groupOpeningHours`), so what it
 * says is what the site says.
 *
 * Like the other dashboard editors, changes are a draft until Save.
 */
export function OpeningHoursForm({ stored, fallback }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<SiteSettingsActionResult | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const saved = toRows(stored ?? fallback);
  const [rows, setRows] = useState<Row[]>(saved);
  // Rebuild the draft when a save or restore brings back a different week.
  const [source, setSource] = useState(stored);
  if (source !== stored) {
    setSource(stored);
    setRows(saved);
  }

  const customised = stored !== null;
  const errors = rows.map(rowError);
  const invalid = errors.some((e) => e !== null);
  const dirty = JSON.stringify(toWeek(rows)) !== JSON.stringify(toWeek(saved));
  const preview = groupOpeningHours(toWeek(rows));

  function update(day: Day, patch: Partial<Row>) {
    setResult(null);
    setRows((current) => current.map((row) => (row.day === day ? { ...row, ...patch } : row)));
  }

  function copyToAll(from: Row) {
    setResult(null);
    setRows((current) =>
      current.map((row) => ({ ...row, open: from.open, opens: from.opens, closes: from.closes })),
    );
  }

  function save() {
    setResult(null);
    setConfirmingReset(false);
    startTransition(async () => {
      const outcome = await saveOpeningHoursAction({ hours: toWeek(rows) });
      setResult(outcome);
      router.refresh();
    });
  }

  function restore() {
    setResult(null);
    startTransition(async () => {
      const outcome = await resetOpeningHoursAction();
      setResult(outcome);
      setConfirmingReset(false);
      router.refresh();
    });
  }

  const message = result ? (result.ok ? result.message : result.error) : "";

  return (
    <section className="border-border flex flex-col gap-5 rounded-lg border p-5">
      <div>
        <h2 className="text-foreground text-lg font-medium">Opening days &amp; hours</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          When you are open. They appear on the website, are given to the website chatbot, and are
          what search engines are told.
        </p>
      </div>

      <p aria-live="polite" className="sr-only">
        {message}
      </p>

      <ul className="divide-border border-border divide-y rounded-md border">
        {rows.map((row, index) => {
          const name = dayName(row.day);
          const error = errors[index];
          return (
            <li key={row.day} className="flex flex-col gap-3 p-4">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
                <span className="text-foreground w-28 shrink-0 text-base font-semibold">
                  {name}
                </span>

                <label className="flex min-h-11 cursor-pointer items-center gap-3">
                  <input
                    type="checkbox"
                    role="switch"
                    className="peer sr-only"
                    checked={row.open}
                    onChange={(e) => update(row.day, { open: e.target.checked })}
                  />
                  {/* The visible switch; the real checkbox above carries focus and state. */}
                  <span
                    aria-hidden="true"
                    className={cn(
                      "peer-focus-visible:ring-ring relative inline-flex h-6 w-11 shrink-0 rounded-full transition-colors peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2",
                      row.open ? "bg-primary" : "bg-muted-foreground/40",
                    )}
                  >
                    <span
                      className={cn(
                        "absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform",
                        row.open && "translate-x-5",
                      )}
                    />
                  </span>
                  <span className="text-foreground w-14 text-sm font-medium">
                    {row.open ? "Open" : "Closed"}
                  </span>
                  <span className="sr-only">{name}</span>
                </label>

                {row.open ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">From</span>
                      <input
                        type="time"
                        step={900}
                        aria-label={`${name} start time`}
                        aria-invalid={error !== null}
                        className={cn(FIELD, "w-36")}
                        value={row.opens}
                        onChange={(e) => update(row.day, { opens: e.target.value })}
                      />
                    </label>
                    <label className="flex items-center gap-2 text-sm">
                      <span className="text-muted-foreground">to</span>
                      <input
                        type="time"
                        step={900}
                        aria-label={`${name} finish time`}
                        aria-invalid={error !== null}
                        className={cn(FIELD, "w-36")}
                        value={row.closes}
                        onChange={(e) => update(row.day, { closes: e.target.value })}
                      />
                    </label>
                  </div>
                ) : (
                  <span className="text-muted-foreground text-sm">
                    Shown as &ldquo;Closed&rdquo; on the website.
                  </span>
                )}

                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="sm:ml-auto"
                  disabled={error !== null}
                  aria-label={`Copy ${name}'s hours to every day`}
                  onClick={() => copyToAll(row)}
                >
                  Copy to all days
                </Button>
              </div>
              {error && <p className="text-destructive text-sm">{error}</p>}
            </li>
          );
        })}
      </ul>

      <div className="bg-muted/50 border-border rounded-md border p-4">
        <p className="text-foreground text-sm font-medium">How it appears on your website</p>
        <dl className="mt-2 flex flex-col gap-1 text-sm">
          {preview.map((group) => (
            <div key={group.label} className="flex flex-wrap gap-x-2">
              <dt className="text-foreground font-medium">{group.label}:</dt>
              <dd className="text-muted-foreground">{group.time}</dd>
            </div>
          ))}
        </dl>
      </div>

      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <Button type="button" onClick={save} disabled={pending || invalid}>
            {pending ? "Saving…" : "Save days & hours"}
          </Button>
          {customised && (
            <>
              <Button
                type="button"
                variant="ghost"
                disabled={pending}
                onClick={() => setConfirmingReset((c) => !c)}
              >
                {confirmingReset ? "Keep my hours" : "Restore original hours"}
              </Button>
              {/* To the right of the button that armed it, so a double-click cannot carry through. */}
              {confirmingReset && (
                <Button type="button" variant="destructive" disabled={pending} onClick={restore}>
                  Yes, restore them
                </Button>
              )}
            </>
          )}
        </div>
        {dirty && !pending && (
          <p className="text-foreground text-sm font-medium">
            You have unsaved changes. The website changes when you save.
          </p>
        )}
        {invalid && (
          <p className="text-destructive text-sm">Fix the times marked above before saving.</p>
        )}
        {result && (
          <p
            aria-hidden="true"
            className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
          >
            {message}
          </p>
        )}
      </div>
    </section>
  );
}
