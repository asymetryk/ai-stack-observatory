import { afterAll, describe, expect, it, vi } from "vitest";
import { handleMcpGet, handleMcpPost } from "../lib/mcp-http";
import * as repositories from "../../../packages/core/src/repository";

const repository = repositories.createRepository(":memory:");
vi.spyOn(repositories, "getRepository").mockReturnValue(repository);
afterAll(() => { vi.restoreAllMocks(); repository.close(); });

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

  it("returns persisted watch decisions through the existing REST route", async () => {
    const item = repository.getStack()[0];
    repository.saveStackItem({ ...item, status: "Watching", usage: "considering", notes: "Wait for required query support" });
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
    const body = (await res.json()) as { ok?: boolean; data: Array<{ technologyId: string; stackItem: { notes: string } }> };
    expect(body.ok).toBe(true);
    expect(body.data.find(saved => saved.technologyId === item.technologyId)?.stackItem.notes).toBe("Wait for required query support");
  });
});
