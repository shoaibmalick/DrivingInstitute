import { headers } from "next/headers";
import { NextResponse } from "next/server";
import { askChatbot, chatRequestSchema } from "@/features/ai-chatbot";
import { isFeatureEnabled } from "@/lib/features";
import { rateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  if (!isFeatureEnabled("aiChatbot")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const ip = (await headers()).get("x-forwarded-for") ?? "unknown";
  const { success } = rateLimit(`chatbot:${ip}`, { max: 10, windowMs: 60_000 });
  if (!success) {
    return NextResponse.json({ error: "Too many messages, please slow down." }, { status: 429 });
  }

  const body = await request.json();
  const parsed = chatRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid message.", issues: parsed.error.issues },
      { status: 400 },
    );
  }

  const reply = await askChatbot(parsed.data);
  return NextResponse.json({ reply });
}
