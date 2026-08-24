import { NextResponse } from "next/server";
import { MCP_TOOLS, runTool, type McpToolName } from "@ai-stack-observatory/core";

function authorized(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const key = header.replace(/^Bearer\s+/i, "");
  return key === "aso_demo" || key === process.env.OBSERVATORY_API_KEY || !process.env.OBSERVATORY_API_KEY;
}

export async function GET() {
  return NextResponse.json({
    name: "AI Stack Observatory",
    tools: MCP_TOOLS,
  });
}

export async function POST(req: Request) {
  if (!authorized(req)) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const body = (await req.json()) as { tool?: string; arguments?: Record<string, string> };
  const tool = body.tool as McpToolName;
  if (!MCP_TOOLS.includes(tool)) {
    return NextResponse.json({ error: "unknown tool" }, { status: 400 });
  }
  return NextResponse.json(runTool(tool, body.arguments ?? {}));
}
