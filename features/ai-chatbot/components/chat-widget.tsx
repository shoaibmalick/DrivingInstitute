"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { useChatbot } from "../hooks/use-chatbot";

export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const { messages, state, sendMessage } = useChatbot();

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const text = draft.trim();
    if (!text) return;
    setDraft("");
    await sendMessage(text);
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="bg-primary text-primary-foreground fixed right-6 bottom-6 rounded-full px-5 py-3 text-sm font-medium shadow-lg"
      >
        Chat with us
      </button>
    );
  }

  return (
    <div className="border-border bg-background fixed right-6 bottom-6 flex h-[28rem] w-80 flex-col rounded-xl border shadow-lg">
      <div className="border-border flex items-center justify-between border-b px-4 py-3">
        <span className="text-foreground text-sm font-medium">Chat</span>
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="text-muted-foreground text-sm"
        >
          Close
        </button>
      </div>

      <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3">
        {messages.length === 0 && (
          <p className="text-muted-foreground text-sm">Ask us anything about our services.</p>
        )}
        {messages.map((message, index) => (
          <p
            key={index}
            className={
              message.role === "user"
                ? "text-foreground bg-secondary ml-auto max-w-[85%] rounded-lg px-3 py-2 text-sm"
                : "text-foreground border-border mr-auto max-w-[85%] rounded-lg border px-3 py-2 text-sm"
            }
          >
            {message.content}
          </p>
        ))}
        {state.status === "sending" && <p className="text-muted-foreground text-sm">Typing…</p>}
        {state.status === "error" && <p className="text-destructive text-sm">{state.message}</p>}
      </div>

      <form onSubmit={handleSubmit} className="border-border flex gap-2 border-t p-3">
        <input
          value={draft}
          onChange={(event) => setDraft(event.target.value)}
          placeholder="Type a message…"
          className="border-border bg-background flex-1 rounded-lg border px-3 py-2 text-sm"
        />
        <Button type="submit" size="sm" disabled={state.status === "sending"}>
          Send
        </Button>
      </form>
    </div>
  );
}
