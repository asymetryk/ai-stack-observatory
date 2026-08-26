import { NextResponse } from "next/server";
import { answerCopilotWithLlm } from "@ai-stack-observatory/core";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(req: Request) {
  const body = (await req.json()) as { question?: string };
  const question = (body.question ?? "").trim();
  if (!question) {
    return NextResponse.json({ error: "question required" }, { status: 400 });
  }
  const result = await answerCopilotWithLlm(question);
  return NextResponse.json(result);
}
