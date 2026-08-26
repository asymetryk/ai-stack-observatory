import { NextResponse } from "next/server";
import { CATALOG, analyzeRepository } from "@ai-stack-observatory/core";

export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as { url?: string };
  const url = body.url ?? "";
  const result = await analyzeRepository(url);
  return NextResponse.json({
    url: result.url,
    catalogSize: CATALOG.length,
    source: result.source,
    card: result.card,
    summary: result.card.summary,
    error: result.error ?? null,
  });
}
