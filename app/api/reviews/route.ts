import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createReviewSchema, submitReview } from "@/features/reviews";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isFeatureEnabled("reviews")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`reviews:${ip}`, { max: 5, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429 },
    );
  }

  const body = await request.json();
  const parsed = createReviewSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid review.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const review = await submitReview(parsed.data);
  return NextResponse.json({ review }, { status: 201 });
}
