import { NextResponse } from "next/server";
import { auth } from "@/auth";

// Next.js 16 renamed the `middleware.ts` convention to `proxy.ts` — this is
// that file, not dead code. See CLAUDE.md "Next.js 16 caveat".
export const proxy = auth((req) => {
  const isDashboardRoute = req.nextUrl.pathname.startsWith("/dashboard");
  if (isDashboardRoute && !req.auth) {
    return NextResponse.redirect(new URL("/login", req.url));
  }
});

export const config = {
  matcher: ["/dashboard/:path*"],
};
