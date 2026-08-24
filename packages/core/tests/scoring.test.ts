import { describe, expect, it } from "vitest";
import { mapRecommendation, opportunityScore, overlapPct, recommend } from "../src/scoring.js";
import { CATALOG, STACK, techById } from "../src/demo-store.js";
import { mapLandscapeRecord } from "../src/ingest/landscape.js";
import { mapMcpServer } from "../src/ingest/mcp-registry.js";
import { runTool } from "../src/tools.js";
import { answerCopilot } from "../src/copilot.js";
import { detectOverlapClusters } from "../src/overlap.js";

describe("scoring", () => {
  it("applies PRD weights", () => {
    const score = opportunityScore({
      capabilityDelta: 1,
      projectHealth: 1,
      stackCompatibility: 1,
      costBenefit: 1,
      adoptionMaturity: 1,
      switchingCost: 0,
      redundancy: 0,
    });
    expect(score).toBeGreaterThan(0.7);
  });

  it("maps high overlap + low delta to IGNORE", () => {
    expect(
      mapRecommendation({ score: 0.4, overlapPct: 85, alreadyActive: false, capabilityDelta: 0.1 }),
    ).toBe("IGNORE");
  });
});

describe("Viking vs Graft fixture", () => {
  it("returns WATCH at 74% overlap and 87% confidence", () => {
    const viking = techById("viking")!;
    const graft = techById("graft")!;
    expect(overlapPct(viking, graft)).toBeGreaterThan(40);
    const card = recommend({ candidate: viking, catalog: CATALOG, stack: STACK });
    expect(card.recommendation).toBe("WATCH");
    expect(card.overlapPct).toBe(74);
    expect(card.closestStackTechnologyId).toBe("graft");
    expect(card.confidence).toBe(87);
    expect(card.reevaluateIf.some((s) => s.includes("OpenCode"))).toBe(true);
  });
});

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

describe("tools and copilot", () => {
  it("analyzes viking via tool", () => {
    const result = runTool("analyze_repository", { url: "https://github.com/example/viking" });
    expect(result.ok).toBe(true);
    expect((result.data as { recommendation: string }).recommendation).toBe("WATCH");
  });

  it("answers memory + OpenCode", () => {
    const answer = answerCopilot("What memory systems am I using that integrate with OpenCode?");
    expect(answer.toLowerCase()).toContain("graft");
    expect(answer.toLowerCase()).toContain("viking");
  });

  it("finds coding harness overlap", () => {
    const clusters = detectOverlapClusters(CATALOG, STACK);
    const coding = clusters.find((c) =>
      c.technologyIds.includes("cursor") && c.technologyIds.includes("codex"),
    );
    expect(coding).toBeTruthy();
  });
});
