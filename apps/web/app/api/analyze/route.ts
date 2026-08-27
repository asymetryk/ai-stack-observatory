import { NextResponse } from "next/server";
import { CATALOG, analyzeRepository } from "@ai-stack-observatory/core";
import { loadLiveOverlay } from "@/lib/notes-store";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as { url?: string };
  const url = body.url ?? "";
  const overlay = await loadLiveOverlay();
  const result = await analyzeRepository(url, {
    stack: overlay.stack,
    notes: overlay.notes,
  });
  return NextResponse.json({
    url: result.url,
    catalogSize: CATALOG.length,
    source: result.source,
    card: result.card,
    summary: result.card.summary,
    error: result.error ?? null,
  });
}
