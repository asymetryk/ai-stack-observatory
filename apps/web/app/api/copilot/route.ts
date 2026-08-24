import { NextResponse } from "next/server";
import { answerCopilot } from "@ai-stack-observatory/core";

export async function POST(req: Request) {
  const body = (await req.json()) as { question?: string };
  return NextResponse.json({ answer: answerCopilot(body.question ?? "") });
}
