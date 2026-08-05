import { services } from "@/config/content/services";
import { siteConfig } from "@/config/site.config";
import { AvailabilityManager, listUpcomingAvailability } from "@/features/booking";

// Reads live slot state, so it must never be prerendered.
export const dynamic = "force-dynamic";

export default async function AvailabilityPage() {
  const { slots, total } = await listUpcomingAvailability();

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">Availability</h1>
        <p className="text-muted-foreground mt-1 text-sm">
          These are the times customers can book on the website. When this list runs out, the
          booking calendar is empty.
        </p>
      </div>

      {total > slots.length && (
        <p className="text-muted-foreground text-sm">
          Showing the next {slots.length} of {total} upcoming slots.
        </p>
      )}

      <AvailabilityManager
        services={services}
        slots={slots}
        timezone={siteConfig.business.timezone}
      />
    </div>
  );
}
