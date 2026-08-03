import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { getPaymentSettings, setPaymentTimingAction } from "@/features/booking";
import { isFeatureEnabled } from "@/lib/features";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  if (!isFeatureEnabled("payments")) {
    notFound();
  }

  const settings = await getPaymentSettings();

  async function saveTiming(formData: FormData) {
    "use server";
    const timing = formData.get("timing");
    if (timing === "UPFRONT" || timing === "AFTER_SERVICE") {
      await setPaymentTimingAction(timing);
    }
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Payment settings</h1>
      <p className="text-muted-foreground max-w-md text-sm">
        Controls when customers pay for services with a deposit configured (see
        config/content/services.ts). This only affects services that have a deposit amount set.
      </p>
      <form action={saveTiming} className="flex max-w-md flex-col gap-4">
        <label className="border-border flex items-start gap-3 rounded-lg border p-4 text-sm">
          <input
            type="radio"
            name="timing"
            value="UPFRONT"
            defaultChecked={settings.timing === "UPFRONT"}
            className="mt-1"
          />
          <span>
            <span className="text-foreground block font-medium">
              Collect deposit online at booking
            </span>
            <span className="text-muted-foreground">
              Customer pays via Stripe before the booking is confirmed (e.g. a gym charging at
              signup).
            </span>
          </span>
        </label>
        <label className="border-border flex items-start gap-3 rounded-lg border p-4 text-sm">
          <input
            type="radio"
            name="timing"
            value="AFTER_SERVICE"
            defaultChecked={settings.timing === "AFTER_SERVICE"}
            className="mt-1"
          />
          <span>
            <span className="text-foreground block font-medium">
              Collect payment in person after the visit
            </span>
            <span className="text-muted-foreground">
              Booking confirms immediately with no online charge; mark it paid from the Bookings tab
              once collected (e.g. a dental office charging at checkout).
            </span>
          </span>
        </label>
        <Button type="submit">Save</Button>
      </form>
    </div>
  );
}
