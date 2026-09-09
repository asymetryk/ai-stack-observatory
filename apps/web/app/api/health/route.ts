import { NextResponse } from "next/server";
import { getRepository } from "@ai-stack-observatory/core";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    getRepository();
    return NextResponse.json({
      ok: true,
      service: "ai-stack-observatory",
      revision: process.env.SOURCE_REVISION ?? "dev",
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Persistent catalog is unavailable" }, { status: 503 });
  }
}
