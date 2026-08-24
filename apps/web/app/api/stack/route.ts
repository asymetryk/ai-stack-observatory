import { NextResponse } from "next/server";
import { STACK, kpis } from "@ai-stack-observatory/core";

export async function GET() {
  return NextResponse.json({ kpis: kpis(), stack: STACK });
}
