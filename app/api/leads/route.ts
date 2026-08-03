import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { createLeadSchema, submitLead } from "@/features/leads";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`leads:${ip}`, { max: 5, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json(
      { error: "Too many requests, please try again shortly." },
      { status: 429 },
    );
  }

  const body = await request.json();
  const parsed = createLeadSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid message details.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const lead = await submitLead(parsed.data);
  return NextResponse.json({ lead }, { status: 201 });
}
