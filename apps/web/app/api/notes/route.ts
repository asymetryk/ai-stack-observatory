import { NextResponse } from "next/server";
import {
  notesForAnalysis,
  notesForStackItem,
  type OperatorNoteDraft,
} from "@ai-stack-observatory/core";
import { appendNote, deleteNote, loadNotes, updateNote } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const url = new URL(req.url);
  const kind = url.searchParams.get("kind");
  const technologyId = url.searchParams.get("technologyId") ?? "";
  const analysisUrl = url.searchParams.get("url") ?? "";
  const notes = await loadNotes();
  if (kind === "stack" && technologyId) {
    return NextResponse.json({ notes: notesForStackItem(notes, technologyId) });
  }
  if (kind === "analysis" && analysisUrl) {
    return NextResponse.json({ notes: notesForAnalysis(notes, analysisUrl) });
  }
  return NextResponse.json({ notes });
}

export async function POST(req: Request) {
  const body = (await req.json()) as Partial<OperatorNoteDraft>;
  const text = body.text?.trim() ?? "";
  if (!text) return NextResponse.json({ error: "text required" }, { status: 400 });
  if (body.kind !== "stack" && body.kind !== "analysis") {
    return NextResponse.json({ error: "kind must be stack or analysis" }, { status: 400 });
  }
  try {
    const note = await appendNote(
      {
        kind: body.kind,
        technologyId: body.technologyId,
        url: body.url,
        text,
      },
      "operator",
    );
    return NextResponse.json({ note });
  } catch (err) {
    const message = err instanceof Error ? err.message : "could not save note";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  const body = (await req.json()) as { id?: string; text?: string };
  const id = body.id?.trim() ?? "";
  const text = body.text?.trim() ?? "";
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  try {
    const note = await updateNote(id, text);
    return NextResponse.json({ note });
  } catch (err) {
    const message = err instanceof Error ? err.message : "could not update note";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(req: Request) {
  const url = new URL(req.url);
  let id = url.searchParams.get("id")?.trim() ?? "";
  if (!id) {
    try {
      const body = (await req.json()) as { id?: string };
      id = body.id?.trim() ?? "";
    } catch {
      id = "";
    }
  }
  if (!id) return NextResponse.json({ error: "id required" }, { status: 400 });
  await deleteNote(id);
  return NextResponse.json({ ok: true, id });
}
