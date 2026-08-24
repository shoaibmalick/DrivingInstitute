"use client";

import { useState, useTransition } from "react";

import { Button } from "@/components/ui/button";
import { formatDateOnly } from "@/lib/format";

import { setEnrolmentStatusAction } from "../api/set-enrolment-status";
import { ENROLMENT_STATUSES } from "../schema/enrolment-actions.schema";

export type EnrolmentRow = {
  id: string;
  name: string;
  email: string;
  phone: string;
  packageTier: string | null;
  serviceSlug: string | null;
  preferredStartDate: Date | null;
  pickupLocation: string | null;
  notes: string | null;
  status: string;
  createdAt: Date;
};

const STATUS_LABEL: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  ENROLLED: "Enrolled",
  CLOSED: "Closed",
};

const STATUS_CLASS: Record<string, string> = {
  NEW: "bg-accent text-accent-foreground",
  CONTACTED: "bg-secondary text-secondary-foreground",
  ENROLLED: "bg-primary text-primary-foreground",
  CLOSED: "bg-muted text-muted-foreground",
};

export function EnrolmentList({ enquiries }: { enquiries: EnrolmentRow[] }) {
  const [pending, startTransition] = useTransition();
  const [feedback, setFeedback] = useState<string | null>(null);

  if (enquiries.length === 0) {
    return (
      <p className="text-muted-foreground text-sm">
        No enquiries match these filters yet. New enquiries from the website appear here.
      </p>
    );
  }

  function move(enquiryId: string, status: string) {
    startTransition(async () => {
      const result = await setEnrolmentStatusAction({ enquiryId, status });
      setFeedback(result.ok ? result.message : result.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {feedback && <p className="text-muted-foreground text-sm">{feedback}</p>}

      <ul className="flex flex-col gap-3">
        {enquiries.map((enquiry) => (
          <li key={enquiry.id} className="border-border bg-card rounded-xl border p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="text-foreground font-medium">{enquiry.name}</p>
                <p className="text-muted-foreground text-sm">
                  <a href={`tel:${enquiry.phone}`} className="hover:underline">
                    {enquiry.phone}
                  </a>
                  {" · "}
                  <a href={`mailto:${enquiry.email}`} className="hover:underline">
                    {enquiry.email}
                  </a>
                </p>
              </div>
              <span
                className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                  STATUS_CLASS[enquiry.status] ?? "bg-muted text-muted-foreground"
                }`}
              >
                {STATUS_LABEL[enquiry.status] ?? enquiry.status}
              </span>
            </div>

            <dl className="text-muted-foreground mt-3 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
              <div>
                <dt className="inline font-medium">Interested in: </dt>
                <dd className="inline">
                  {enquiry.packageTier
                    ? `${enquiry.packageTier} package`
                    : (enquiry.serviceSlug ?? "—")}
                </dd>
              </div>
              <div>
                <dt className="inline font-medium">Preferred start: </dt>
                {/*
                  formatDateOnly, not the timezone-shifting formatters: this
                  column holds UTC midnight of a chosen calendar day, and
                  converting it to Toronto renders the day before.
                */}
                <dd className="inline">
                  {enquiry.preferredStartDate
                    ? formatDateOnly(enquiry.preferredStartDate)
                    : "not specified"}
                </dd>
              </div>
              {enquiry.pickupLocation && (
                <div>
                  <dt className="inline font-medium">Pickup: </dt>
                  <dd className="inline">{enquiry.pickupLocation}</dd>
                </div>
              )}
              <div>
                <dt className="inline font-medium">Enquired: </dt>
                <dd className="inline">{formatDateOnly(enquiry.createdAt)}</dd>
              </div>
            </dl>

            {enquiry.notes && (
              <p className="text-foreground mt-3 text-sm whitespace-pre-wrap">{enquiry.notes}</p>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {ENROLMENT_STATUSES.filter((status) => status !== enquiry.status).map((status) => (
                <Button
                  key={status}
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={pending}
                  onClick={() => move(enquiry.id, status)}
                >
                  {STATUS_LABEL[status]}
                </Button>
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
