"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import type { TeamMemberRecord } from "../api/list-team";
import { saveTeamAction, type TeamActionResult } from "../api/save-team";

type Draft = {
  /**
   * Stable React key. A member added in the browser has no database id yet,
   * and keying on the array index would make every input lose focus and swap
   * values the moment a row moved.
   */
  key: string;
  id?: string;
  name: string;
  role: string;
  bio: string;
  photo: string;
};

type TeamEditorProps = {
  members: TeamMemberRecord[];
  /**
   * Photo paths whose licence legally requires visible credit. Replacing one
   * of these is the single action on this page with a consequence outside the
   * website, so it gets said out loud rather than left in a config comment.
   */
  attributionRequiredSrcs: string[];
};

let draftCounter = 0;
const nextKey = () => `draft-${draftCounter++}`;

function toDraft(member: TeamMemberRecord): Draft {
  return {
    key: member.id,
    id: member.id,
    name: member.name,
    role: member.role,
    bio: member.bio,
    photo: member.photo ?? "",
  };
}

export function TeamEditor({ members, attributionRequiredSrcs }: TeamEditorProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<TeamActionResult | null>(null);
  const [drafts, setDrafts] = useState<Draft[]>(() => members.map(toDraft));

  const requiresAttribution = new Set(attributionRequiredSrcs);

  function update(key: string, field: keyof Omit<Draft, "key" | "id">, value: string) {
    setDrafts((current) =>
      current.map((draft) => (draft.key === key ? { ...draft, [field]: value } : draft)),
    );
  }

  function move(index: number, direction: -1 | 1) {
    const target = index + direction;
    if (target < 0 || target >= drafts.length) return;
    setDrafts((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
  }

  function remove(key: string) {
    setDrafts((current) => current.filter((draft) => draft.key !== key));
  }

  function add() {
    setDrafts((current) => [
      ...current,
      { key: nextKey(), name: "", role: "", bio: "", photo: "" },
    ]);
  }

  function onSave() {
    setResult(null);
    startTransition(async () => {
      const outcome = await saveTeamAction({
        members: drafts.map(({ id, name, role, bio, photo }) => ({ id, name, role, bio, photo })),
      });
      setResult(outcome);
      // Re-fetch so the ids of newly created members arrive, and so a second
      // save doesn't try to create them all over again.
      if (outcome.ok) router.refresh();
    });
  }

  return (
    <section className="border-border flex flex-col gap-5 rounded-lg border p-5">
      <div>
        <h2 className="text-foreground text-lg font-medium">Who you&apos;ll meet</h2>
        <p className="text-muted-foreground mt-1 text-sm">
          The people shown on the homepage, in this order. Changes appear on the site as soon as you
          save.
        </p>
      </div>

      {drafts.length === 0 && (
        <p className="text-muted-foreground text-sm">
          No team members. The homepage will not show a team section at all until you add someone.
        </p>
      )}

      <ol className="flex flex-col gap-4">
        {drafts.map((draft, index) => (
          <li key={draft.key} className="border-border flex flex-col gap-4 rounded-lg border p-4">
            <div className="flex items-start gap-4">
              {/* The real card crop. TeamGrid renders portraits at 4:5 with
                  object-cover, so a landscape photo loses its subject's head —
                  better to find that out here than on the live homepage. */}
              <div className="bg-muted relative aspect-[4/5] w-20 shrink-0 overflow-hidden rounded-md">
                {draft.photo.trim() !== "" && (
                  // Deliberately not next/image: this is an admin preview of a
                  // path that may not resolve yet, and next/image throws on a
                  // bad src where a plain img just shows nothing.
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={draft.photo}
                    alt=""
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )}
              </div>

              <div className="flex min-w-0 flex-1 flex-col gap-3">
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-foreground font-medium">Name</span>
                  <input
                    value={draft.name}
                    onChange={(event) => update(draft.key, "name", event.target.value)}
                    placeholder="Dr. Jane Doe"
                    className="border-border rounded-md border px-3 py-2"
                  />
                </label>
                <label className="flex flex-col gap-1 text-sm">
                  <span className="text-foreground font-medium">Role</span>
                  <input
                    value={draft.role}
                    onChange={(event) => update(draft.key, "role", event.target.value)}
                    placeholder="Associate Dentist, DDS"
                    className="border-border rounded-md border px-3 py-2"
                  />
                </label>
              </div>
            </div>

            <label className="flex flex-col gap-1 text-sm">
              <span className="text-foreground font-medium">Short bio</span>
              <textarea
                value={draft.bio}
                onChange={(event) => update(draft.key, "bio", event.target.value)}
                rows={3}
                placeholder="A sentence or two about their experience and how they work with patients."
                className="border-border rounded-md border px-3 py-2"
              />
            </label>

            <label className="flex flex-col gap-1 text-sm">
              <span className="text-foreground font-medium">Photo</span>
              <input
                value={draft.photo}
                onChange={(event) => update(draft.key, "photo", event.target.value)}
                placeholder="/images/team/jane-doe.jpg"
                className="border-border rounded-md border px-3 py-2"
              />
              <span className="text-muted-foreground">
                A file already uploaded to the site, written as a path — not a web address. Leave
                blank for a plain portrait.
              </span>
            </label>

            {requiresAttribution.has(draft.photo.trim()) && (
              <p className="text-muted-foreground text-sm">
                This photo is licensed stock and its licence requires a visible credit. Changing or
                removing it also removes its entry from the credits page, which is correct — but the
                photo file must not then be used anywhere else on the site.
              </p>
            )}

            <div className="flex items-center gap-4 text-sm">
              <button
                type="button"
                onClick={() => move(index, -1)}
                disabled={index === 0}
                className="text-foreground underline disabled:no-underline disabled:opacity-40"
              >
                Move up
              </button>
              <button
                type="button"
                onClick={() => move(index, 1)}
                disabled={index === drafts.length - 1}
                className="text-foreground underline disabled:no-underline disabled:opacity-40"
              >
                Move down
              </button>
              <button
                type="button"
                onClick={() => remove(draft.key)}
                className="text-destructive underline"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ol>

      <div className="flex flex-wrap items-center gap-4">
        <button
          type="button"
          onClick={add}
          className="border-border text-foreground rounded-md border px-4 py-2 text-sm font-medium"
        >
          Add team member
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={pending}
          className="bg-primary text-primary-foreground rounded-md px-4 py-2 text-sm font-medium disabled:opacity-50"
        >
          {pending ? "Saving…" : "Save team"}
        </button>
        {result && (
          <p className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}>
            {result.ok ? result.message : result.error}
          </p>
        )}
      </div>
    </section>
  );
}
