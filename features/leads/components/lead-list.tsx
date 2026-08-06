"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { markLeadHandledAction, type LeadActionResult } from "../api/mark-lead-handled";

/** Narrow view-model with the date preformatted — see ReviewModerationList. */
export type LeadRow = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  message: string;
  status: "NEW" | "HANDLED";
  receivedLabel: string;
};

export function LeadList({ leads, emptyMessage }: { leads: LeadRow[]; emptyMessage: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [result, setResult] = useState<LeadActionResult | null>(null);
  const [actingId, setActingId] = useState<string | null>(null);

  function markHandled(id: string) {
    setResult(null);
    setActingId(id);

    startTransition(async () => {
      setResult(await markLeadHandledAction({ leadId: id }));
      router.refresh();
      setActingId(null);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      <p aria-live="polite" className="sr-only">
        {result ? (result.ok ? result.message : result.error) : ""}
      </p>
      {result && (
        // aria-hidden because the live region above already announces this
        // text; without it a screen reader reads the same message twice.
        <p
          aria-hidden="true"
          className={result.ok ? "text-foreground text-sm" : "text-destructive text-sm"}
        >
          {result.ok ? result.message : result.error}
        </p>
      )}

      {/* Here rather than in the page so the status line above survives when
          the list empties — filtering to "New" and handling the last one would
          otherwise unmount the confirmation along with the row. */}
      {leads.length === 0 && <p className="text-muted-foreground text-sm">{emptyMessage}</p>}

      {leads.map((lead) => (
        <div
          key={lead.id}
          className="border-border flex flex-col gap-3 rounded-lg border p-4 text-sm sm:flex-row sm:items-start sm:justify-between"
        >
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-foreground font-medium">
              {lead.name} · {lead.email}
              {lead.phone && ` · ${lead.phone}`}
            </p>
            <p className="text-muted-foreground">{lead.message}</p>
            <p className="text-muted-foreground">
              {lead.receivedLabel} · {lead.status === "NEW" ? "New" : "Handled"}
            </p>
          </div>

          {lead.status === "NEW" && (
            <div className="shrink-0">
              <Button
                variant="ghost"
                size="sm"
                disabled={pending}
                onClick={() => markHandled(lead.id)}
              >
                {actingId === lead.id ? "Marking…" : "Mark handled"}
              </Button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
