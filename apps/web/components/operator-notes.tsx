"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { OperatorNote } from "@ai-stack-observatory/core";
import { withBasePath } from "@/lib/base-path";

export function OperatorNotes({ notes }: { notes: OperatorNote[] }) {
  if (notes.length === 0) return null;
  return (
    <div className="mt-3 space-y-2">
      {notes.map((note) => (
        <NoteCard key={note.id} note={note} />
      ))}
    </div>
  );
}

function NoteCard({ note }: { note: OperatorNote }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(note.text);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldId = `edit-${note.id}`;

  async function save(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(withBasePath("/api/notes"), {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: note.id, text: trimmed }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `Update failed (${res.status})`);
      setEditing(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not update note");
    } finally {
      setPending(false);
    }
  }

  async function remove() {
    if (pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(withBasePath(`/api/notes?id=${encodeURIComponent(note.id)}`), {
        method: "DELETE",
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `Remove failed (${res.status})`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not remove note");
      setPending(false);
    }
  }

  return (
    <aside className="rounded-md border border-evaluate/30 bg-bg px-3 py-2">
      <p className="text-[11px] font-semibold uppercase text-evaluate">Your note</p>
      {editing ? (
        <form onSubmit={save} className="mt-2 space-y-2">
          <label className="sr-only" htmlFor={fieldId}>
            Edit note
          </label>
          <textarea
            id={fieldId}
            value={text}
            onChange={(e) => setText(e.target.value)}
            disabled={pending}
            rows={3}
            className="w-full rounded-md border border-line bg-panel px-3 py-2 text-sm leading-6"
          />
          {error ? (
            <p className="text-sm text-retire" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="submit"
              disabled={pending || !text.trim()}
              className="h-11 cursor-pointer rounded-md bg-evaluate px-3 text-sm text-black disabled:opacity-50"
            >
              Save
            </button>
            <button
              type="button"
              className="h-11 cursor-pointer rounded-md border border-line px-3 text-sm text-muted hover:text-white"
              onClick={() => {
                setEditing(false);
                setText(note.text);
                setError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : (
        <>
          <p className="mt-1 text-pretty text-sm leading-6">{note.text}</p>
          {error ? (
            <p className="mt-2 text-sm text-retire" role="alert">
              {error}
            </p>
          ) : null}
          <div className="mt-2 flex flex-wrap gap-1">
            <button
              type="button"
              className="inline-flex h-11 cursor-pointer items-center px-3 text-sm text-muted hover:text-white"
              onClick={() => setEditing(true)}
            >
              Edit
            </button>
            <button
              type="button"
              disabled={pending}
              className="inline-flex h-11 cursor-pointer items-center px-3 text-sm text-muted hover:text-white disabled:opacity-50"
              onClick={() => void remove()}
            >
              Remove
            </button>
          </div>
        </>
      )}
    </aside>
  );
}

export function AddNoteForm({
  kind,
  technologyId,
  url,
}: {
  kind: "stack" | "analysis";
  technologyId?: string;
  url?: string;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fieldId = `note-${kind}-${technologyId ?? url ?? "new"}`;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || pending) return;
    setPending(true);
    setError(null);
    try {
      const res = await fetch(withBasePath("/api/notes"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind, technologyId, url, text: trimmed }),
      });
      const body = (await res.json()) as { error?: string };
      if (!res.ok) throw new Error(body.error ?? `Save failed (${res.status})`);
      setText("");
      setOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save note");
    } finally {
      setPending(false);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        className="mt-2 inline-flex h-11 cursor-pointer items-center text-sm text-evaluate underline decoration-evaluate/40 underline-offset-2 hover:text-white"
        onClick={() => setOpen(true)}
      >
        Add note
      </button>
    );
  }

  return (
    <form onSubmit={submit} className="mt-3 space-y-2">
      <label className="sr-only" htmlFor={fieldId}>
        Operator note
      </label>
      <textarea
        id={fieldId}
        value={text}
        onChange={(e) => setText(e.target.value)}
        disabled={pending}
        rows={3}
        className="w-full rounded-md border border-line bg-bg px-3 py-2 text-sm leading-6"
        placeholder="One durable preference or decision…"
      />
      {error ? (
        <p className="text-sm text-retire" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={pending || !text.trim()}
          className="h-11 cursor-pointer rounded-md bg-evaluate px-3 text-sm text-black disabled:opacity-50"
        >
          Save note
        </button>
        <button
          type="button"
          className="h-11 cursor-pointer rounded-md border border-line px-3 text-sm text-muted hover:text-white"
          onClick={() => {
            setOpen(false);
            setError(null);
          }}
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
