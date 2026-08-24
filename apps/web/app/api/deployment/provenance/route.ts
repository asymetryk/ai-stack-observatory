import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    service: "ai-stack-observatory",
    lane: process.env.UAT_LANE ?? "local",
    revision: process.env.SOURCE_REVISION ?? "dev",
  });
}
