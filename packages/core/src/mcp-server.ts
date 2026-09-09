import { createMcpHandler, McpServer } from "@modelcontextprotocol/server";
import { MCP_TOOL_SPECS, MCP_TOOLS } from "./types.js";
import { runTool, toolInputSchemas, type ToolResult } from "./tools.js";

export const OBSERVATORY_MCP_NAME = "ai-stack-observatory";
export const OBSERVATORY_MCP_VERSION = "0.1.0";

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

export function createObservatoryMcpServer() {
  const server = new McpServer(
    { name: OBSERVATORY_MCP_NAME, version: OBSERVATORY_MCP_VERSION },
    { capabilities: { tools: {} } },
  );
  for (const name of MCP_TOOLS) {
    server.registerTool(
      name,
      {
        description: MCP_TOOL_SPECS.find(spec => spec.name === name)?.description ?? name,
        inputSchema: toolInputSchemas[name],
        annotations: {
          readOnlyHint: !["analyze_repository", "find_alternatives", "build_stack", "set_stack_item", "save_decision"].includes(name),
          destructiveHint: false,
        },
      },
      async (args: Record<string, unknown>) => toolResult(await runTool(name, args)),
    );
  }
  return server;
}

export function createObservatoryMcpHandler() {
  return createMcpHandler(() => createObservatoryMcpServer(), {
    legacy: "stateless",
  });
}
