import { NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    service: "ai-stack-observatory",
    lane: process.env.UAT_LANE ?? "local",
    revision: process.env.SOURCE_REVISION ?? "dev",
    sourceDigest: process.env.SOURCE_DIGEST ?? null,
    artifactDigest: process.env.ARTIFACT_DIGEST ?? null,
    persistence: process.env.OBSERVATORY_DB_PATH ? "sqlite-volume" : "workspace-sqlite",
  });
}
