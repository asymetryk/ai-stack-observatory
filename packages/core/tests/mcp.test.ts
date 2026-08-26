import { describe, expect, it } from "vitest";
import { MCP_TOOLS } from "../src/types.js";
import { createObservatoryMcpHandler, mcpDiscovery } from "../src/mcp-server.js";

const handler = createObservatoryMcpHandler();

function mcpHeaders() {
  return {
    "content-type": "application/json",
    accept: "application/json, text/event-stream",
  };
}

async function parseMcpResponse(res: Response): Promise<unknown> {
  const contentType = res.headers.get("content-type") ?? "";
  const text = await res.text();
  if (contentType.includes("text/event-stream")) {
    const dataLines = text
      .split("\n")
      .map((line) => line.trim())
      .filter((line) => line.startsWith("data:"))
      .map((line) => line.slice(5).trim())
      .filter((line) => line && line !== "[DONE]");
    const last = dataLines.at(-1);
    if (!last) throw new Error(`empty SSE body: ${text}`);
    return JSON.parse(last);
  }
  return JSON.parse(text);
}

async function rpc(method: string, params: Record<string, unknown> = {}, id = 1) {
  const res = await handler.fetch(
    new Request("http://observatory.test/mcp", {
      method: "POST",
      headers: mcpHeaders(),
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    }),
  );
  expect(res.ok).toBe(true);
  return parseMcpResponse(res) as Promise<{
    result?: Record<string, unknown>;
    error?: { message: string };
  }>;
}

describe("MCP discovery", () => {
  it("advertises streamable HTTP and the eight tools", () => {
    const discovery = mcpDiscovery();
    expect(discovery.protocol).toBe("mcp");
    expect(discovery.transport).toBe("streamable-http");
    expect(discovery.tools).toEqual([...MCP_TOOLS]);
  });
});

describe("MCP Streamable HTTP", () => {
  it("initializes, lists tools, and calls get_stack", async () => {
    const init = await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "observatory-test", version: "0" },
    });
    expect(init.result?.serverInfo).toMatchObject({ name: "ai-stack-observatory" });
    expect(init.error).toBeUndefined();

    const listed = await rpc("tools/list", {}, 2);
    const tools = listed.result?.tools as Array<{ name: string }> | undefined;
    expect(tools?.map((tool) => tool.name).sort()).toEqual([...MCP_TOOLS].sort());

    const called = await rpc("tools/call", { name: "get_stack", arguments: {} }, 3);
    const content = called.result?.content as Array<{ type: string; text: string }> | undefined;
    expect(content?.[0]?.type).toBe("text");
    const stack = JSON.parse(content?.[0]?.text ?? "[]") as unknown[];
    expect(stack.length).toBeGreaterThan(5);
  });
});
