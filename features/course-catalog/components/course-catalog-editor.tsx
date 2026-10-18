"use client";

import { useRouter } from "next/navigation";
import { type ReactNode, useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import { BDE_CORE, TAX_NOTE } from "@/config/content/packages";

import { resetCourseCatalogAction, saveCourseCatalogAction } from "../api/save-course-catalog";
import type { CourseCatalogActionResult } from "../api/save-course-catalog";
import { type CourseCatalog, parsePrice } from "../schema/course-catalog.schema";

/*
 * Form state keeps every number as the string the admin typed, so a box can be
 * empty mid-edit. It is converted once, on save, and the server validates the
 * result: a blank or non-numeric price becomes null and comes back as "Enter a
 * price for…", rather than being quietly saved as $0.
 *
 * Each list row carries a `key` made up on the client. Rows are added, removed
 * and reordered by sorting, and an index key would hand one row's half-typed
 * text to its neighbour.
 */

type Line = { key: number; text: string; isUpgrade: boolean };
type TierDraft = {
  tier: CourseCatalog["tiers"][number]["tier"];
  name: string;
  description: string;
  price: string;
  inCarHours: string;
  roadTestVehicle: boolean;
  includes: Line[];
};
type PackageRow = { key: number; hours: string; price: string };
type LessonDraft = {
  licence: CourseCatalog["lessonClasses"][number]["licence"];
  heading: string;
  audience: string;
  blurb: string;
  hourlyPrice: string;
  skills: { key: number; text: string }[];
  packages: PackageRow[];
};

let nextKey = 0;
const newKey = () => ++nextKey;

function toDraft(catalog: CourseCatalog): { tiers: TierDraft[]; lessons: LessonDraft[] } {
  const price = (value: string) => String(parsePrice(value) ?? "");
  return {
    tiers: catalog.tiers.map((tier) => ({
      tier: tier.tier,
      name: tier.name,
      description: tier.description,
      price: price(tier.price),
      inCarHours: tier.inCarHours === null ? "" : String(tier.inCarHours),
      roadTestVehicle: tier.roadTestVehicle ?? false,
      includes: tier.includes.map((line) => ({ key: newKey(), ...line })),
    })),
    lessons: catalog.lessonClasses.map((lesson) => ({
      licence: lesson.licence,
      heading: lesson.heading,
      audience: lesson.audience,
      blurb: lesson.blurb,
      hourlyPrice: price(lesson.hourlyPrice),
      skills: lesson.skills.map((text) => ({ key: newKey(), text })),
      packages: lesson.packages.map((pack) => ({
        key: newKey(),
        hours: String(pack.hours),
        price: price(pack.price),
      })),
    })),
  };
}

/** "" and anything non-numeric become null, which the schema reports by name. */
function num(value: string): number | null {
  const trimmed = value.trim().replace(/^\$/, "");
  if (trimmed === "") return null;
  const parsed = Number(trimmed);
  return Number.isFinite(parsed) ? parsed : null;
}

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1 text-sm">
      <span className="text-foreground font-medium">{label}</span>
      {children}
    </label>
  );
}

function MoneyInput({
  value,
  onChange,
  ariaLabel,
}: {
  value: string;
  onChange: (value: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div className="relative">
      <span
        aria-hidden
        className="text-muted-foreground pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-sm"
      >
        $
      </span>
      <input
        className={`${FIELD} pl-7`}
        inputMode="decimal"
        aria-label={ariaLabel}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

/**
 * The course catalogue, editable by staff: BDE package tiers, hourly
 * lessons and every price on the site.
 *
 * Saves the whole catalogue at once, like the team editor. Two people editing
 * prices in the same minute is not a case a small office runs into, and a
 * single atomic write means the site never shows half an edit.
 */
export function CourseCatalogEditor({
  catalog,
  customised,
}: {
  catalog: CourseCatalog;
  customised: boolean;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<CourseCatalogActionResult | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const [draft, setDraft] = useState(() => toDraft(catalog));
  // The catalogue the draft was built from. When a save or reset brings back a
  // different one, the draft is rebuilt from it during render (React's
  // "adjusting state when a prop changes" pattern), so after a reset the form
  // shows the defaults rather than the text that was just discarded.
  const [source, setSource] = useState(catalog);
  if (source !== catalog) {
    setSource(catalog);
    setDraft(toDraft(catalog));
  }

  const setTier = (index: number, patch: Partial<TierDraft>) =>
    setDraft((d) => ({
      ...d,
      tiers: d.tiers.map((tier, i) => (i === index ? { ...tier, ...patch } : tier)),
    }));
  const setLesson = (index: number, patch: Partial<LessonDraft>) =>
    setDraft((d) => ({
      ...d,
      lessons: d.lessons.map((lesson, i) => (i === index ? { ...lesson, ...patch } : lesson)),
    }));

  function save() {
    setResult(null);
    setConfirmingReset(false);
    startTransition(async () => {
      const outcome = await saveCourseCatalogAction({
        tiers: draft.tiers.map((tier) => ({
          tier: tier.tier,
          name: tier.name,
          description: tier.description,
          price: num(tier.price),
          inCarHours: num(tier.inCarHours),
          roadTestVehicle: tier.roadTestVehicle,
          includes: tier.includes.map((line) => ({ text: line.text, isUpgrade: line.isUpgrade })),
        })),
        lessonClasses: draft.lessons.map((lesson) => ({
          licence: lesson.licence,
          heading: lesson.heading,
          audience: lesson.audience,
          blurb: lesson.blurb,
          hourlyPrice: num(lesson.hourlyPrice),
          skills: lesson.skills.map((skill) => skill.text),
          packages: lesson.packages.map((pack) => ({
            hours: num(pack.hours),
            price: num(pack.price),
          })),
        })),
      });
      setResult(outcome);
      router.refresh();
    });
  }

  function reset() {
    setResult(null);
    startTransition(async () => {
      const outcome = await resetCourseCatalogAction();
      setResult(outcome);
      setConfirmingReset(false);
      router.refresh();
    });
  }

  const message = result ? (result.ok ? result.message : result.error) : "";

  // Shown under both sets of buttons, because the form is long enough that
  // whichever Save was pressed, the other one is off screen. Announced once,
  // by the live region below.
  const status = result && (
    <p
      aria-hidden="true"
      className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
    >
      {message}
    </p>
  );

  const actions = (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" onClick={save} disabled={pending}>
        {pending ? "Saving…" : "Save prices and details"}
      </Button>
      {customised && (
        <>
          <Button
            type="button"
            variant="ghost"
            onClick={() => setConfirmingReset((value) => !value)}
            disabled={pending}
          >
            {confirmingReset ? "Keep my changes" : "Reset to defaults"}
          </Button>
          {/* Rendered to the right of the button that armed it, so a
              double-click cannot carry through to the reset. */}
          {confirmingReset && (
            <Button type="button" variant="destructive" onClick={reset} disabled={pending}>
              Yes, reset everything
            </Button>
          )}
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-3">
        <p className="text-muted-foreground text-sm">
          {customised
            ? "The website is showing the prices and details you saved here."
            : "The website is showing the prices it was set up with. Change anything below and save to update it."}{" "}
          Package prices are shown before tax (&ldquo;{TAX_NOTE}&rdquo;); lesson prices include tax.
          They appear on the homepage, the packages and courses pages, and the booking form.
        </p>
        {actions}
        <p aria-live="polite" className="sr-only">
          {message}
        </p>
        {status}
      </div>

      <section className="border-border flex flex-col gap-6 rounded-lg border p-5">
        <div>
          <h2 className="text-foreground text-lg font-medium">BDE course packages</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            The three full BDE courses shown on the packages page and the homepage. Every one
            includes the MTO core of {BDE_CORE.onlineHours} online, {BDE_CORE.homeworkHours}{" "}
            homework and {BDE_CORE.inCarHours} in-car hours.
          </p>
        </div>

        {draft.tiers.map((tier, index) => (
          <fieldset
            key={tier.tier}
            className="border-border flex flex-col gap-4 border-t pt-5 first-of-type:border-t-0 first-of-type:pt-0"
          >
            <legend className="text-foreground mb-3 text-base font-semibold">{tier.name}</legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <Field label="Package name">
                <input
                  className={FIELD}
                  value={tier.name}
                  onChange={(e) => setTier(index, { name: e.target.value })}
                />
              </Field>
              <Field label="Price">
                <MoneyInput value={tier.price} onChange={(price) => setTier(index, { price })} />
              </Field>
              <Field label="In-car hours">
                <input
                  className={FIELD}
                  inputMode="numeric"
                  value={tier.inCarHours}
                  onChange={(e) => setTier(index, { inCarHours: e.target.value })}
                />
              </Field>
            </div>
            <Field label="Description">
              <textarea
                className={FIELD}
                rows={2}
                value={tier.description}
                onChange={(e) => setTier(index, { description: e.target.value })}
              />
            </Field>
            <label className="flex min-h-11 items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="size-4"
                checked={tier.roadTestVehicle}
                onChange={(e) => setTier(index, { roadTestVehicle: e.target.checked })}
              />
              <span className="text-foreground">Includes our car for the road test</span>
            </label>

            <div className="flex flex-col gap-2">
              <p className="text-foreground text-sm font-medium">What&apos;s included</p>
              <p className="text-muted-foreground text-xs">
                Tick &ldquo;Highlight&rdquo; on the line this package adds over the one below it, so
                it stands out on the card.
              </p>
              <ul className="flex flex-col gap-2">
                {tier.includes.map((line, lineIndex) => (
                  <li key={line.key} className="flex flex-wrap items-center gap-2">
                    <input
                      className={`${FIELD} min-w-0 flex-1 basis-60`}
                      aria-label={`${tier.name}, included item ${lineIndex + 1}`}
                      value={line.text}
                      onChange={(e) =>
                        setTier(index, {
                          includes: tier.includes.map((l) =>
                            l.key === line.key ? { ...l, text: e.target.value } : l,
                          ),
                        })
                      }
                    />
                    <label className="flex min-h-11 items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        className="size-4"
                        checked={line.isUpgrade}
                        onChange={(e) =>
                          setTier(index, {
                            includes: tier.includes.map((l) =>
                              l.key === line.key ? { ...l, isUpgrade: e.target.checked } : l,
                            ),
                          })
                        }
                      />
                      Highlight
                    </label>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${tier.name} included item ${lineIndex + 1}`}
                      onClick={() =>
                        setTier(index, {
                          includes: tier.includes.filter((l) => l.key !== line.key),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setTier(index, {
                      includes: [...tier.includes, { key: newKey(), text: "", isUpgrade: false }],
                    })
                  }
                >
                  Add an included item
                </Button>
              </div>
            </div>
          </fieldset>
        ))}
      </section>

      <section className="border-border flex flex-col gap-6 rounded-lg border p-5">
        <div>
          <h2 className="text-foreground text-lg font-medium">Hourly lessons</h2>
          <p className="text-muted-foreground mt-1 text-sm">
            Single lessons by the hour, and the road-test packages shown on the courses page.
          </p>
        </div>

        {draft.lessons.map((lesson, index) => (
          <fieldset
            key={lesson.licence}
            className="border-border flex flex-col gap-4 border-t pt-5 first-of-type:border-t-0 first-of-type:pt-0"
          >
            <legend className="text-foreground mb-3 text-base font-semibold">
              {lesson.licence} lessons
            </legend>
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="sm:col-span-2">
                <Field label="Heading">
                  <input
                    className={FIELD}
                    value={lesson.heading}
                    onChange={(e) => setLesson(index, { heading: e.target.value })}
                  />
                </Field>
              </div>
              <Field label="Price per hour">
                <MoneyInput
                  value={lesson.hourlyPrice}
                  onChange={(hourlyPrice) => setLesson(index, { hourlyPrice })}
                />
              </Field>
            </div>
            <Field label="Who it is for (one sentence, shown on the homepage)">
              <input
                className={FIELD}
                value={lesson.audience}
                onChange={(e) => setLesson(index, { audience: e.target.value })}
              />
            </Field>
            <Field label="Description (shown on the courses page)">
              <textarea
                className={FIELD}
                rows={2}
                value={lesson.blurb}
                onChange={(e) => setLesson(index, { blurb: e.target.value })}
              />
            </Field>

            <div className="flex flex-col gap-2">
              <p className="text-foreground text-sm font-medium">Skills covered</p>
              <ul className="flex flex-col gap-2">
                {lesson.skills.map((skill, skillIndex) => (
                  <li key={skill.key} className="flex items-center gap-2">
                    <input
                      className={`${FIELD} min-w-0 flex-1`}
                      aria-label={`${lesson.licence} skill ${skillIndex + 1}`}
                      value={skill.text}
                      onChange={(e) =>
                        setLesson(index, {
                          skills: lesson.skills.map((s) =>
                            s.key === skill.key ? { ...s, text: e.target.value } : s,
                          ),
                        })
                      }
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${lesson.licence} skill ${skillIndex + 1}`}
                      onClick={() =>
                        setLesson(index, {
                          skills: lesson.skills.filter((s) => s.key !== skill.key),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLesson(index, { skills: [...lesson.skills, { key: newKey(), text: "" }] })
                  }
                >
                  Add a skill
                </Button>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              <p className="text-foreground text-sm font-medium">Road-test packages</p>
              <p className="text-muted-foreground text-xs">
                Lesson hours plus our car for the road test. They are listed by hours on the site,
                whatever order you type them in.
              </p>
              <ul className="flex flex-col gap-2">
                {lesson.packages.map((pack, packIndex) => (
                  <li key={pack.key} className="flex flex-wrap items-center gap-2">
                    <input
                      className={`${FIELD} w-20`}
                      inputMode="numeric"
                      aria-label={`${lesson.licence} road-test package ${packIndex + 1}, hours`}
                      value={pack.hours}
                      onChange={(e) =>
                        setLesson(index, {
                          packages: lesson.packages.map((p) =>
                            p.key === pack.key ? { ...p, hours: e.target.value } : p,
                          ),
                        })
                      }
                    />
                    <span className="text-muted-foreground text-sm">hours for</span>
                    <div className="w-32">
                      <MoneyInput
                        ariaLabel={`${lesson.licence} road-test package ${packIndex + 1}, price`}
                        value={pack.price}
                        onChange={(price) =>
                          setLesson(index, {
                            packages: lesson.packages.map((p) =>
                              p.key === pack.key ? { ...p, price } : p,
                            ),
                          })
                        }
                      />
                    </div>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      aria-label={`Remove ${lesson.licence} road-test package ${packIndex + 1}`}
                      onClick={() =>
                        setLesson(index, {
                          packages: lesson.packages.filter((p) => p.key !== pack.key),
                        })
                      }
                    >
                      Remove
                    </Button>
                  </li>
                ))}
              </ul>
              <div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    setLesson(index, {
                      packages: [...lesson.packages, { key: newKey(), hours: "", price: "" }],
                    })
                  }
                >
                  Add a road-test package
                </Button>
              </div>
            </div>
          </fieldset>
        ))}
      </section>

      <div className="flex flex-col gap-3">
        {actions}
        {status}
      </div>
    </div>
  );
}
