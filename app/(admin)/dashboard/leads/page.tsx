import { listAllLeads, markLeadHandledAction } from "@/features/leads";

export const dynamic = "force-dynamic";

export default async function LeadsPage() {
  const { leads, total } = await listAllLeads();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Leads</h1>
      {total > leads.length && (
        // Capped so the page stays loadable as records accumulate; say what
        // is being withheld rather than truncating silently.
        <p className="text-muted-foreground text-sm">
          Showing the {leads.length} most recent of {total} leads.
        </p>
      )}
      <div className="flex flex-col gap-3">
        {leads.length === 0 && <p className="text-muted-foreground text-sm">No messages yet.</p>}
        {leads.map((lead) => (
          <div
            key={lead.id}
            className="border-border flex items-center justify-between rounded-lg border p-4 text-sm"
          >
            <div>
              <p className="text-foreground font-medium">
                {lead.name} · {lead.email}
                {lead.phone ? ` · ${lead.phone}` : ""}
              </p>
              <p className="text-muted-foreground">{lead.message}</p>
              <p className="text-muted-foreground">Status: {lead.status}</p>
            </div>
            {lead.status === "NEW" && (
              <form
                action={async () => {
                  "use server";
                  await markLeadHandledAction(lead.id);
                }}
              >
                <button type="submit" className="text-foreground text-sm underline">
                  Mark handled
                </button>
              </form>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
