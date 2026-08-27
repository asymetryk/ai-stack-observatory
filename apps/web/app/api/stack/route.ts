import { NextResponse } from "next/server";
import { kpis } from "@ai-stack-observatory/core";
import { loadLiveOverlay } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export async function GET() {
  const overlay = await loadLiveOverlay();
  return NextResponse.json({
    kpis: kpis(overlay.stack),
    stack: overlay.stack,
    notes: overlay.notes,
  });
}
