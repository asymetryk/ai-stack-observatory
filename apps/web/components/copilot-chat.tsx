"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { CopilotPageContext, OperatorNote, StackPatch } from "@ai-stack-observatory/core";
import { MarkdownBody } from "@/components/markdown-body";
import { withBasePath } from "@/lib/base-path";

const STARTERS = [
  "Which subscriptions overlap?",
  "What is Ohmypi versus Cursor?",
  "What memory systems am I using?",
  "Is OpenClaw still in use?",
  "What is my monthly spend?",
];

type Message = {
  role: "user" | "assistant";
  content: string;
  source?: "llm" | "overlay";
  savedNotes?: OperatorNote[];
  editedNotes?: OperatorNote[];
  deletedIds?: string[];
  patches?: StackPatch[];
};

function mutationLabels(message: Message): string[] {
  const labels: string[] = [];
  for (const note of message.savedNotes ?? []) {
    labels.push(
      note.kind === "stack" ? `Saved note · ${note.technologyId}` : "Saved note · this analysis",
    );
  }
  for (const note of message.editedNotes ?? []) {
    labels.push(
      note.kind === "stack" ? `Updated note · ${note.technologyId}` : "Updated note · this analysis",
    );
  }
  for (const id of message.deletedIds ?? []) {
    labels.push(`Removed note · ${id}`);
  }
  for (const patch of message.patches ?? []) {
    const status = patch.status ? ` → ${patch.status}` : "";
    labels.push(`Stack change · ${patch.technologyId}${status}`);
  }
  return labels;
}

export function CopilotChat({
  context,
  variant,
  inputId,
}: {
  context: CopilotPageContext;
  variant: "page" | "dock";
  inputId: string;
}) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content:
        "Ask about the overlay. Notes are part of every analysis. I can add, edit, or remove notes, and change a stack status when you ask.",
    },
  ]);
  const listRef = useRef<HTMLDivElement>(null);
  const compact = variant === "dock";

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
        body: JSON.stringify({ question: text, context }),
      });
      const body = (await res.json()) as {
        answer?: string;
        source?: "llm" | "overlay";
        savedNotes?: OperatorNote[];
        editedNotes?: OperatorNote[];
        deletedIds?: string[];
        patches?: StackPatch[];
        error?: string;
      };
      if (!res.ok || !body.answer) {
        throw new Error(body.error ?? `Copilot HTTP ${res.status}`);
      }
      const next: Message = {
        role: "assistant",
        content: body.answer,
        source: body.source,
        savedNotes: body.savedNotes,
        editedNotes: body.editedNotes,
        deletedIds: body.deletedIds,
        patches: body.patches,
      };
      setMessages((m) => [...m, next]);
      if (mutationLabels(next).length) router.refresh();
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
    <div className={`flex min-h-0 flex-1 flex-col ${compact ? "gap-3" : "max-w-3xl gap-4"}`}>
      <div
        ref={listRef}
        className={`min-h-0 flex-1 space-y-4 overflow-auto rounded-lg border border-line bg-bg p-4 ${
          compact ? "" : "min-h-[20rem]"
        }`}
        aria-live="polite"
      >
        {messages.map((m, i) => (
          <div key={`${m.role}-${i}`} className={m.role === "user" ? "flex justify-end" : ""}>
            {m.role === "user" ? (
              <p className="max-w-[min(32rem,80%)] rounded-2xl bg-evaluate/15 px-4 py-2.5 text-pretty text-sm leading-6">
                {m.content}
              </p>
            ) : (
              <article className="rounded-xl border border-line bg-panel p-4">
                <MarkdownBody>{m.content}</MarkdownBody>
                {m.source ? (
                  <p className="mt-3">
                    <span className="inline-flex rounded-full border border-evaluate/40 px-2 py-0.5 text-[11px] font-semibold text-evaluate">
                      {m.source === "llm" ? "OmniRoute" : "overlay matcher"}
                    </span>
                  </p>
                ) : null}
                {mutationLabels(m).length ? (
                  <ul className="mt-3 flex flex-wrap gap-1.5">
                    {mutationLabels(m).map((label) => (
                      <li key={label}>
                        <p className="inline-block rounded-md border border-use/40 px-2 py-1 text-xs text-use">
                          {label}
                        </p>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            )}
          </div>
        ))}
        {pending ? <p className="text-sm text-muted">Thinking…</p> : null}
      </div>
      {error ? (
        <p className="text-sm text-retire" role="alert">
          {error}
        </p>
      ) : null}
      {compact ? null : (
        <div className="flex flex-wrap gap-2">
          {STARTERS.map((starter) => (
            <button
              key={starter}
              type="button"
              disabled={pending}
              onClick={() => void ask(starter)}
              className="min-h-11 cursor-pointer rounded-md border border-line bg-panel px-3 py-1.5 text-left text-sm text-muted hover:bg-panel-2 hover:text-white disabled:opacity-50"
            >
              {starter}
            </button>
          ))}
        </div>
      )}
      <form onSubmit={send} className="flex gap-2">
        <label className="sr-only" htmlFor={inputId}>
          Ask about your stack or save a note
        </label>
        <textarea
          id={inputId}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          disabled={pending}
          rows={compact ? 3 : 2}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              void ask(q);
            }
          }}
          placeholder="Ask or save a note…"
          className="min-h-11 flex-1 resize-y rounded-md border border-line bg-panel px-3 py-2 text-sm leading-6"
        />
        <button
          type="submit"
          disabled={pending || !q.trim()}
          className="h-11 shrink-0 cursor-pointer self-end rounded-md bg-evaluate px-4 text-sm font-semibold text-black disabled:opacity-50"
        >
          Ask
        </button>
      </form>
    </div>
  );
}
