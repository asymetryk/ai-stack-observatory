import { describe, expect, it } from "vitest";
import { handleMcpGet, handleMcpPost } from "../lib/mcp-http";

describe("MCP HTTP route", () => {
  it("returns discovery JSON for a browser GET", async () => {
    const res = await handleMcpGet(new Request("http://observatory.test/mcp"));
    expect(res.status).toBe(200);
    const body = (await res.json()) as { protocol?: string; tools?: string[] };
    expect(body.protocol).toBe("mcp");
    expect(body.tools).toContain("get_stack");
  });

  it("serves JSON-RPC initialize", async () => {
    const res = await handleMcpPost(
      new Request("http://observatory.test/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          accept: "application/json, text/event-stream",
          authorization: "Bearer aso_demo",
        },
        body: JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          method: "initialize",
          params: {
            protocolVersion: "2025-03-26",
            capabilities: {},
            clientInfo: { name: "web-test", version: "0" },
          },
        }),
      }),
    );
    expect(res.status).toBe(200);
    const text = await res.text();
    expect(text).toContain("ai-stack-observatory");
  });

  it("keeps the demo REST wrapper for { tool, arguments }", async () => {
    const res = await handleMcpPost(
      new Request("http://observatory.test/mcp", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: "Bearer aso_demo",
        },
        body: JSON.stringify({ tool: "get_watchlist", arguments: {} }),
      }),
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as { ok?: boolean; name?: string };
    expect(body.ok).toBe(true);
    expect(body.name).toBe("get_watchlist");
  });
});
