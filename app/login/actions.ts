"use server";

import { AuthError } from "next-auth";
import { headers } from "next/headers";
import { signIn } from "@/auth";
import { clientIp } from "@/lib/client-ip";
import { checkLoginThrottle, describeRetryWait } from "@/lib/login-throttle";

export async function loginAction(
  _prevState: string | undefined,
  formData: FormData,
): Promise<string | undefined> {
  /**
   * Enforcement lives in auth.ts's `authorize`, because that is the only point
   * both routes into a session pass through — this action and the Auth.js
   * endpoint at POST /api/auth/callback/admin, which proxy.ts does not match.
   *
   * This check is here purely so the *message* is honest. Without it a
   * throttled attempt is indistinguishable from a wrong password, and the one
   * person most likely to see it is a receptionist who has mistyped twice and
   * now cannot tell why the right password appears to be failing.
   */
  const throttle = checkLoginThrottle(`login:${clientIp(await headers())}`);
  if (throttle.throttled) {
    return `Too many sign-in attempts. Please try again ${describeRetryWait(
      throttle.retryAfterSeconds,
    )}.`;
  }

  try {
    await signIn("admin", {
      email: formData.get("email"),
      password: formData.get("password"),
      redirectTo: "/dashboard",
    });
  } catch (error) {
    if (error instanceof AuthError) {
      return "Invalid email or password.";
    }
    throw error;
  }
}
