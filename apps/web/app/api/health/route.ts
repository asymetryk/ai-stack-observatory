import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "ai-stack-observatory",
    revision: process.env.SOURCE_REVISION ?? "dev",
  });
}
