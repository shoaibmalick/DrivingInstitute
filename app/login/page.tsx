import type { Metadata } from "next";
import { siteConfig } from "@/config/site.config";
import { LoginForm } from "./login-form";

// noindex: a staff sign-in page has no business in search results.
export const metadata: Metadata = {
  title: `Sign in — ${siteConfig.business.name}`,
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-24">
      <div className="flex w-full max-w-sm flex-col gap-6">
        <h1 className="text-foreground text-2xl font-semibold tracking-tight">Admin sign in</h1>
        <LoginForm />
      </div>
    </main>
  );
}
