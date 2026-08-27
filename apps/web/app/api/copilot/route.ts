import { NextResponse } from "next/server";
import { answerCopilotWithLlm, type CopilotPageContext } from "@ai-stack-observatory/core";
import { applyCopilotActions, loadLiveOverlay } from "@/lib/notes-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as {
    question?: string;
    context?: CopilotPageContext;
  };
  const question = (body.question ?? "").trim();
  if (!question) {
    return NextResponse.json({ error: "question required" }, { status: 400 });
  }
  const overlay = await loadLiveOverlay();
  const result = await answerCopilotWithLlm(question, {
    context: body.context,
    notes: overlay.notes,
    stack: overlay.stack,
  });
  const applied = await applyCopilotActions(result.actions);
  return NextResponse.json({
    answer: result.answer,
    source: result.source,
    savedNotes: applied.savedNotes,
    editedNotes: applied.editedNotes,
    deletedIds: applied.deletedIds,
    patches: applied.patches,
  });
}
