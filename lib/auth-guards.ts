import { auth } from "@/auth";

/**
 * Assert the caller is a signed-in admin, or throw.
 *
 * Why this is not `if (!session)`: admin and customer are two separate
 * credential spaces sharing one NextAuth instance (see the Auth.js note in
 * CLAUDE.md), so a signed-in *customer* has a perfectly valid session. A bare
 * truthiness check therefore admits any logged-in customer to every admin
 * mutation — cancelling other people's bookings, marking invoices paid,
 * approving their own reviews.
 *
 * proxy.ts already gates /dashboard/:path* by role, and a Server Action POSTs
 * to the path it was rendered from, so that covers these today. This is the
 * defence in depth CLAUDE.md's "Never Do" list asks for: the action must not
 * depend on a routing rule staying correct forever.
 *
 * Kept in one place so the check cannot drift between call sites.
 */
export async function requireAdmin(): Promise<void> {
  const session = await auth();
  if (session?.user?.role !== "admin") {
    throw new Error("Unauthorized");
  }
}
