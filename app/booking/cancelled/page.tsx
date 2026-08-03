import Link from "next/link";
import { siteConfig } from "@/config/site.config";

export default function BookingCancelledPage() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center gap-4 px-6 py-24 text-center">
      <h1 className="text-foreground text-2xl font-semibold tracking-tight">Payment cancelled</h1>
      <p className="text-muted-foreground max-w-md text-sm">
        Your appointment wasn&apos;t confirmed since the deposit wasn&apos;t completed. No charge
        was made — feel free to try booking again, or call {siteConfig.business.name} at{" "}
        {siteConfig.business.phone}.
      </p>
      <Link href="/" className="text-primary text-sm underline">
        Back to homepage
      </Link>
    </main>
  );
}
