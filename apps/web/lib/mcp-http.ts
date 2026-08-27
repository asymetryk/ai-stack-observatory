import { MCP_TOOLS, runTool, type McpToolName } from "@ai-stack-observatory/core";
import { createObservatoryMcpHandler, mcpDiscovery } from "@ai-stack-observatory/core/mcp";
import { loadLiveOverlay } from "./notes-store";

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Mcp-Protocol-Version",
  "Access-Control-Expose-Headers": "Mcp-Session-Id, MCP-Protocol-Version",
};

const mcpHandler = createObservatoryMcpHandler(async () => {
  const overlay = await loadLiveOverlay();
  return { stack: overlay.stack, notes: overlay.notes };
});

export function mcpAuthorized(req: Request) {
  const header = req.headers.get("authorization") ?? "";
  const key = header.replace(/^Bearer\s+/i, "");
  return key === "aso_demo" || key === process.env.OBSERVATORY_API_KEY || !process.env.OBSERVATORY_API_KEY;
}

function withCors(response: Response) {
  const headers = new Headers(response.headers);
  for (const [key, value] of Object.entries(CORS_HEADERS)) {
    headers.set(key, value);
  }
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function json(data: unknown, status = 200) {
  return withCors(
    new Response(JSON.stringify(data), {
      status,
      headers: { "Content-Type": "application/json" },
    }),
  );
}

function unauthorized() {
  return json(
    { jsonrpc: "2.0", error: { code: -32001, message: "unauthorized" }, id: null },
    401,
  );
}

function isJsonRpc(body: unknown): body is { jsonrpc: string } {
  return Boolean(body && typeof body === "object" && "jsonrpc" in body && (body as { jsonrpc?: string }).jsonrpc === "2.0");
}

function wantsMcpGet(req: Request) {
  const accept = req.headers.get("accept") ?? "";
  return Boolean(req.headers.get("mcp-protocol-version") || accept.includes("text/event-stream"));
}

export function handleMcpOptions() {
  return new Response(null, { status: 204, headers: CORS_HEADERS });
}

export function handleMcpDiscovery() {
  return json(mcpDiscovery());
}

export async function handleMcpGet(req: Request) {
  if (!wantsMcpGet(req)) {
    return handleMcpDiscovery();
  }
  if (!mcpAuthorized(req)) return unauthorized();
  return withCors(await mcpHandler.fetch(req));
}

export async function handleMcpPost(req: Request) {
  if (!mcpAuthorized(req)) return unauthorized();

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return json({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }, 400);
  }

  if (isJsonRpc(body)) {
    return withCors(await mcpHandler.fetch(req, { parsedBody: body }));
  }

  const rest = body as { tool?: string; arguments?: Record<string, string> };
  const tool = rest.tool as McpToolName;
  if (!tool || !MCP_TOOLS.includes(tool)) {
    return json({ error: "unknown tool" }, 400);
  }
  const overlay = await loadLiveOverlay();
  return json(runTool(tool, rest.arguments ?? {}, { stack: overlay.stack, notes: overlay.notes }));
}

export async function handleMcpDelete(req: Request) {
  if (!mcpAuthorized(req)) return unauthorized();
  return withCors(await mcpHandler.fetch(req));
}
