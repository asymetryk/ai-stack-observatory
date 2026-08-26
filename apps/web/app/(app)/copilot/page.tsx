"use client";

import { useRef, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { withBasePath } from "@/lib/base-path";

const STARTERS = [
  "Which subscriptions overlap?",
  "What is Ohmypi versus Cursor?",
  "What memory systems am I using?",
  "Is OpenClaw still in use?",
  "What is my monthly spend?",
];

type Message = { role: "user" | "assistant"; content: string; source?: "llm" | "overlay" };

export default function CopilotPage() {
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Ask about the overlay: coding harnesses vs agentic runtimes, spend, overlap, or a named tool. Answers come from your stack decisions, not a generic chatbot.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);

  async function ask(question: string) {
    const text = question.trim();
    if (!text || pending) return;
    setError(null);
    setPending(true);
    setQ("");
    setMessages((m) => [...m, { role: "user", content: text }]);
    try {
      const res = await fetch(withBasePath("/api/copilot"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question: text }),
      });
      const body = (await res.json()) as { answer?: string; source?: "llm" | "overlay"; error?: string };
      if (!res.ok || !body.answer) {
        throw new Error(body.error ?? `Copilot HTTP ${res.status}`);
      }
      setMessages((m) => [...m, { role: "assistant", content: body.answer!, source: body.source }]);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Copilot request failed";
      setError(message);
    } finally {
      setPending(false);
      queueMicrotask(() => listRef.current?.scrollTo({ top: listRef.current.scrollHeight }));
    }
  }

  function send(event: React.FormEvent) {
    event.preventDefault();
    void ask(q);
  }

  return (
    <AppShell current="/copilot">
      <h1 className="text-balance text-xl font-semibold">AI Copilot</h1>
      <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
        Grounded in the operator overlay. OmniRoute answers when reachable; otherwise the overlay matcher still replies.
      </p>
      <div
        ref={listRef}
        className="mt-4 max-h-[min(60vh,32rem)] space-y-3 overflow-auto rounded-lg border border-line bg-panel p-4"
        aria-live="polite"
      >
        {messages.map((m, i) => (
          <div key={`${m.role}-${i}`}>
            <p className={m.role === "assistant" ? "text-pretty text-sm" : "text-pretty text-sm text-evaluate"}>
              {m.content}
            </p>
            {m.source ? (
              <p className="mt-1 text-xs text-muted">{m.source === "llm" ? "OmniRoute" : "overlay matcher"}</p>
            ) : null}
          </div>
        ))}
        {pending ? <p className="text-sm text-muted">Thinking…</p> : null}
      </div>
      {error ? (
        <p className="mt-2 text-sm text-retire" role="alert">
          {error}
        </p>
      ) : null}
      <div className="mt-3 flex flex-wrap gap-2">
        {STARTERS.map((starter) => (
          <button
            key={starter}
            type="button"
            disabled={pending}
            onClick={() => void ask(starter)}
            className="rounded-md border border-line px-3 py-1.5 text-left text-sm text-muted hover:bg-panel-2 hover:text-white disabled:opacity-50"
          >
            {starter}
          </button>
        ))}
      </div>
      <form onSubmit={send} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="copilot-q">
          Ask about your stack
        </label>
        <input
          id="copilot-q"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={pending}
          className="h-11 flex-1 rounded-md border border-line bg-panel px-3"
        />
        <button type="submit" disabled={pending || !q.trim()} className="rounded-md bg-evaluate px-4 text-black disabled:opacity-50">
          Ask
        </button>
      </form>
    </AppShell>
  );
}
