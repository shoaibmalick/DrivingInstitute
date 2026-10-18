import Form from "next/form";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { FIELD } from "@/components/ui/field";
import type { G1QuestionFilters } from "@/server/services/g1QuestionService";
import { CATEGORY_LABELS, CATEGORY_ORDER } from "../api/quiz";

/**
 * A server component; the URL holds the filter state. Same shape as
 * LeadFiltersForm — see that file for why the fields sit in a keyed div and
 * why "Clear filters" is a Link.
 */
export function QuestionFiltersForm({ active }: { active: G1QuestionFilters }) {
  const hasFilters = Object.keys(active).length > 0;
  const status = active.active === undefined ? "" : active.active ? "active" : "hidden";

  return (
    <Form action="" className="border-border flex flex-wrap items-end gap-3 rounded-lg border p-4">
      <div key={JSON.stringify(active)} className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-sm">
          <span className="text-foreground font-medium">Search</span>
          <input name="q" defaultValue={active.search ?? ""} className={FIELD} />
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-foreground font-medium">Section</span>
          <select name="category" defaultValue={active.category ?? ""} className={FIELD}>
            <option value="">Both</option>
            {CATEGORY_ORDER.map((category) => (
              <option key={category} value={category}>
                {CATEGORY_LABELS[category]}
              </option>
            ))}
          </select>
        </label>

        <label className="flex flex-col gap-1 text-sm">
          <span className="text-foreground font-medium">Status</span>
          <select name="status" defaultValue={status} className={FIELD}>
            <option value="">Any</option>
            <option value="active">Shown to students</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
      </div>

      <Button type="submit" size="sm">
        Filter
      </Button>

      {hasFilters && (
        <Link
          href="/dashboard/g1-questions"
          className="text-muted-foreground hover:text-foreground px-2 py-2 text-sm underline underline-offset-4"
        >
          Clear filters
        </Link>
      )}
    </Form>
  );
}
