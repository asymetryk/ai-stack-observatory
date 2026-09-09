import { NextResponse } from "next/server";
import { ObservatoryError, runTool, type McpToolName } from "@ai-stack-observatory/core";

export async function apiResponse(action: () => unknown | Promise<unknown>) {
  try {
    const result = await action();
    return result instanceof Response ? result : NextResponse.json(result);
  } catch (error) {
    if (error instanceof ObservatoryError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: error.status });
    }
    if (error instanceof SyntaxError) return NextResponse.json({ error: "Invalid JSON request", code: "invalid_input" }, { status: 400 });
    console.error("Observatory request failed", error);
    return NextResponse.json({ error: "Request failed; no result was fabricated. Try again or check service logs.", code: "internal_error" }, { status: 500 });
  }
}

export async function toolResponse(name: McpToolName, args: Record<string, unknown>) {
  const result = await runTool(name, args);
  return NextResponse.json(result.data, { status: result.ok ? 200 : result.status ?? 400 });
}

export async function requestObject(req: Request): Promise<Record<string, unknown>> {
  const body: unknown = await req.json();
  if (!body || typeof body !== "object" || Array.isArray(body)) throw new ObservatoryError("invalid_input", "A JSON object is required");
  return body as Record<string, unknown>;
}
