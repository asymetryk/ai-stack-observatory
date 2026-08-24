"use client";

import { useState } from "react";
import { answerCopilot } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";

export default function CopilotPage() {
  const [q, setQ] = useState("Which subscriptions overlap?");
  const [messages, setMessages] = useState<Array<{ role: "user" | "assistant"; content: string }>>([
    {
      role: "assistant",
      content:
        "Highest overlap: Cursor, Codex, OpenCode, Antigravity — 81% shared coding-harness capabilities. Graft vs Viking is 74% memory overlap.",
    },
  ]);

  function send(event: React.FormEvent) {
    event.preventDefault();
    const reply = answerCopilot(q);
    setMessages((m) => [...m, { role: "user", content: q }, { role: "assistant", content: reply }]);
  }

  return (
    <AppShell current="/copilot">
      <h1 className="text-xl font-semibold">AI Copilot</h1>
      <div className="mt-4 space-y-3 rounded-lg border border-line bg-panel p-4">
        {messages.map((m, i) => (
          <p key={i} className={m.role === "assistant" ? "text-sm" : "text-sm text-evaluate"}>
            {m.content}
          </p>
        ))}
      </div>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="h-11 flex-1 rounded-md border border-line bg-panel px-3"
          aria-label="Ask about your stack"
        />
        <button className="rounded-md bg-evaluate px-4 text-black">Ask</button>
      </form>
    </AppShell>
  );
}
