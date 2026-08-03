import { headers } from "next/headers";
import { NextResponse } from "next/server";
import {
  CustomerEmailTakenError,
  signUpCustomer,
  signupSchema,
} from "@/features/customer-accounts";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isFeatureEnabled("customerAccounts")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`customer-signup:${ip}`, { max: 5, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429 },
    );
  }

  const body = await request.json();
  const parsed = signupSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid signup details.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    await signUpCustomer(parsed.data);
    return NextResponse.json({ success: true }, { status: 201 });
  } catch (error) {
    if (error instanceof CustomerEmailTakenError) {
      return NextResponse.json({ error: error.message }, { status: 409 });
    }
    throw error;
  }
}
