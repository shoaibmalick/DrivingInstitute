import Link from "next/link";
import { auth, signOut } from "@/auth";
import { isFeatureEnabled } from "@/lib/features";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-border flex items-center justify-between border-b px-6 py-4">
        <nav className="flex gap-4 text-sm font-medium">
          <Link href="/dashboard/bookings" className="text-foreground">
            Bookings
          </Link>
          {isFeatureEnabled("booking") && (
            <Link href="/dashboard/availability" className="text-foreground">
              Availability
            </Link>
          )}
          <Link href="/dashboard/leads" className="text-foreground">
            Leads
          </Link>
          {isFeatureEnabled("reviews") && (
            <Link href="/dashboard/reviews" className="text-foreground">
              Reviews
            </Link>
          )}
          {/* Ungated: the theme and team sections apply to every client, so
              this used to be a link that never rendered in any repo with
              payments switched off. */}
          <Link href="/dashboard/settings" className="text-foreground">
            Settings
          </Link>
        </nav>
        <div className="flex items-center gap-4 text-sm">
          <span className="text-muted-foreground">{session?.user?.email}</span>
          <form
            action={async () => {
              "use server";
              await signOut({ redirectTo: "/login" });
            }}
          >
            <button type="submit" className="text-foreground underline">
              Sign out
            </button>
          </form>
        </div>
      </header>
      <main className="flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
