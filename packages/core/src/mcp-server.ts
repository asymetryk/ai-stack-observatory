import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import { MCP_TOOL_SPECS, MCP_TOOLS } from "./types.js";
import { runTool, type ToolOverlay, type ToolResult } from "./tools.js";

export const OBSERVATORY_MCP_NAME = "ai-stack-observatory";
export const OBSERVATORY_MCP_VERSION = "0.1.0";

const emptyInput = z.object({});
const searchInput = z.object({
  q: z.string().optional().describe("Search query against name, id, or category"),
  query: z.string().optional().describe("Alias of q"),
});
const idsInput = z.object({
  ids: z
    .union([z.string(), z.array(z.string())])
    .optional()
    .describe("Technology ids, comma-separated or as an array"),
});
const urlInput = z.object({
  url: z.string().optional().describe("GitHub repository URL"),
});
const idInput = z.object({
  id: z.string().optional().describe("Technology id"),
});

function stringifyArgs(args: Record<string, unknown> | undefined): Record<string, string | undefined> {
  const out: Record<string, string | undefined> = {};
  if (!args) return out;
  for (const [key, value] of Object.entries(args)) {
    if (value == null) continue;
    out[key] = Array.isArray(value) ? value.map(String).join(",") : String(value);
  }
  return out;
}

function toolResult(result: ToolResult) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(result.data, null, 2) }],
    isError: !result.ok,
  };
}

export function mcpDiscovery() {
  return {
    name: "AI Stack Observatory",
    server: OBSERVATORY_MCP_NAME,
    version: OBSERVATORY_MCP_VERSION,
    transport: "streamable-http",
    protocol: "mcp",
    tools: [...MCP_TOOLS],
    auth: "Bearer aso_demo",
  };
}

export type OverlayProvider = () => ToolOverlay | Promise<ToolOverlay>;

export function createObservatoryMcpServer(getOverlay?: OverlayProvider) {
  const server = new McpServer(
    { name: OBSERVATORY_MCP_NAME, version: OBSERVATORY_MCP_VERSION },
    { capabilities: { tools: {} } },
  );

  const spec = (name: (typeof MCP_TOOL_SPECS)[number]["name"]) =>
    MCP_TOOL_SPECS.find((item) => item.name === name)?.description ?? name;

  async function overlay(): Promise<ToolOverlay> {
    if (!getOverlay) return {};
    return await getOverlay();
  }

  server.registerTool(
    "search_technology",
    { description: spec("search_technology"), inputSchema: searchInput },
    async (args) => toolResult(runTool("search_technology", stringifyArgs(args), await overlay())),
  );
  server.registerTool(
    "get_stack",
    { description: spec("get_stack"), inputSchema: emptyInput },
    async () => toolResult(runTool("get_stack", {}, await overlay())),
  );
  server.registerTool(
    "compare_tools",
    { description: spec("compare_tools"), inputSchema: idsInput },
    async (args) => toolResult(runTool("compare_tools", stringifyArgs(args), await overlay())),
  );
  server.registerTool(
    "analyze_repository",
    { description: spec("analyze_repository"), inputSchema: urlInput },
    async (args) => toolResult(runTool("analyze_repository", stringifyArgs(args), await overlay())),
  );
  server.registerTool(
    "find_alternatives",
    { description: spec("find_alternatives"), inputSchema: idInput },
    async (args) => toolResult(runTool("find_alternatives", stringifyArgs(args), await overlay())),
  );
  server.registerTool(
    "get_recommendation",
    { description: spec("get_recommendation"), inputSchema: idInput },
    async (args) => toolResult(runTool("get_recommendation", stringifyArgs(args), await overlay())),
  );
  server.registerTool(
    "get_subscription_cost",
    { description: spec("get_subscription_cost"), inputSchema: emptyInput },
    async () => toolResult(runTool("get_subscription_cost", {}, await overlay())),
  );
  server.registerTool(
    "get_watchlist",
    { description: spec("get_watchlist"), inputSchema: emptyInput },
    async () => toolResult(runTool("get_watchlist", {}, await overlay())),
  );

  return server;
}

export function createObservatoryMcpHandler(getOverlay?: OverlayProvider) {
  return createMcpHandler(() => createObservatoryMcpServer(getOverlay), {
    legacy: "stateless",
  });
}
