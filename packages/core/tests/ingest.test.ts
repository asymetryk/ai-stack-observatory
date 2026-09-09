import { describe, expect, it } from "vitest";
import { mapLandscapeRecord } from "../src/ingest/landscape.js";
import { mapMcpServer } from "../src/ingest/mcp-registry.js";



describe("ingest mappers", () => {
  it("maps landscape records", () => {
    const t = mapLandscapeRecord({
      id: "zep",
      display_name: "Zep",
      sections: ["Dedicated memory layers"],
      license: "MIT",
    });
    expect(t.categories).toContain("memory");
    expect(t.openSource).toBe(true);
  });

  it("maps MCP registry servers", () => {
    const t = mapMcpServer({ name: "io.github.example/files", description: "Files" });
    expect(t.categories).toContain("mcp-server");
    expect(t.capabilities.mcp).toBe("yes");
  });
});

