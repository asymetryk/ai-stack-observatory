import { afterAll, describe, expect, it, vi } from "vitest";
import { createObservatoryMcpHandler } from "../src/mcp-server.js";
import * as repositories from "../src/repository.js";

const handler = createObservatoryMcpHandler();
const repository = repositories.createRepository(":memory:");
vi.spyOn(repositories, "getRepository").mockReturnValue(repository);
afterAll(() => { vi.restoreAllMocks(); repository.close(); });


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
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify({ jsonrpc: "2.0", id, method, params }),
    }),
  );
  expect(res.ok).toBe(true);
  return parseMcpResponse(res) as Promise<{
    result?: Record<string, unknown>;
    error?: { message: string };
  }>;
}


describe("MCP Streamable HTTP", () => {
  it("initializes, advertises planner tools and reads persisted operator edits", async () => {
    const item = repository.getStack()[0];
    repository.saveStackItem({ ...item, preference: "Prefer the existing workflow; verify query coverage before replacement" });
    const init = await rpc("initialize", {
      protocolVersion: "2025-03-26",
      capabilities: {},
      clientInfo: { name: "observatory-test", version: "0" },
    });
    expect(init.result?.serverInfo).toMatchObject({ name: "ai-stack-observatory" });
    expect(init.error).toBeUndefined();

    const listed = await rpc("tools/list", {}, 2);
    const tools = listed.result?.tools as Array<{ name: string }> | undefined;
    expect(tools?.map(tool => tool.name)).toEqual(expect.arrayContaining(["get_stack", "build_stack", "save_decision", "compare_tools"]));

    const called = await rpc("tools/call", { name: "get_stack", arguments: {} }, 3);
    const content = called.result?.content as Array<{ type: string; text: string }> | undefined;
    expect(content?.[0]?.type).toBe("text");
    const stack = JSON.parse(content?.[0]?.text ?? "[]") as Array<{ technologyId: string; preference: string }>;
    expect(stack.find(saved => saved.technologyId === item.technologyId)?.preference).toBe("Prefer the existing workflow; verify query coverage before replacement");
  });
});
