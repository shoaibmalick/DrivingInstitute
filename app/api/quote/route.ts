import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { quoteRequestSchema, submitQuoteRequest } from "@/features/quote-calculator";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isFeatureEnabled("quoteCalculator")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`quote:${ip}`, { max: 5, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429 },
    );
  }

  const body = await request.json();
  const parsed = quoteRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid quote request.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  try {
    const result = await submitQuoteRequest(parsed.data);
    return NextResponse.json(result, { status: 201 });
  } catch {
    return NextResponse.json(
      { error: "Unable to calculate a quote for that service." },
      { status: 400 },
    );
  }
}
