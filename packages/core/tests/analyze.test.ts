import { describe, expect, it } from "vitest";
import { analyzeRepository, inferCategoriesFromText, technologyFromSnapshot } from "../src/analyze-url.js";
import { extractJsonObject, parseStackJudgment } from "../src/analyze-llm.js";
import { closestInStack, recommend } from "../src/scoring.js";
import { CATALOG, STACK } from "../src/demo-store.js";
import type { GithubSnapshot } from "../src/ingest/github.js";
import type { Technology } from "../src/types.js";

const dashboardReadme = `# OpenCode Dashboard

A real-time browser-based Kanban board that visualizes agent activity in OpenCode. Watch beads (tasks) move through agent stages.

The dashboard will be available at http://localhost:3333.
`;

function dashboardSnapshot(): GithubSnapshot {
  return {
    owner: "GZakhar88",
    repo: "opencode-agents-dashboard",
    htmlUrl: "https://github.com/GZakhar88/opencode-agents-dashboard",
    description: null,
    homepage: null,
    stars: 1,
    forks: 0,
    openIssues: 0,
    pushedAt: "2026-02-26T18:26:29Z",
    license: "MIT",
    language: "TypeScript",
    topics: [],
    defaultBranch: "main",
    readmeExcerpt: dashboardReadme,
  };
}

describe("unknown GitHub analysis", () => {
  it("does not treat sparse unknown repos as Caveman substitutes", () => {
    const candidate: Technology = {
      id: "opencode-agents-dashboard",
      name: "opencode-agents-dashboard",
      vendor: "GZakhar88",
      description: "GitHub repository",
      categories: [],
      capabilities: { api: "partial", cli: "partial" },
      openSource: true,
      deployment: "hybrid",
      health: {
        momentum: "low",
        maturity: "nascent",
        switchingCost: "low",
        adoption: "stable",
      },
    };
    expect(closestInStack(candidate, CATALOG, STACK)?.id).not.toBe("caveman");
    const card = recommend({ candidate, catalog: CATALOG, stack: STACK });
    expect(card.closestStackTechnologyId).not.toBe("caveman");
  });

  it("reads README instead of inventing orchestration+api", () => {
    const tech = technologyFromSnapshot(dashboardSnapshot());
    expect(tech.description.toLowerCase()).toContain("kanban");
    expect(tech.capabilities).toEqual({});
    expect(inferCategoriesFromText(dashboardReadme)).toContain("observability");
    expect(inferCategoriesFromText("ElevenLabs text-to-speech voice clone")).toContain("voice");
    expect(inferCategoriesFromText("oh-my-pi terminal coding agent omp")).toContain("coding-harness");
  });

  it("uses LLM judgment for unknown repos and will not name Caveman as closest", async () => {
    const result = await analyzeRepository(
      "https://github.com/GZakhar88/opencode-agents-dashboard",
      {
        fetchSnapshot: async () => dashboardSnapshot(),
        judge: async () => ({
          summary:
            "OpenCode plugin plus localhost Kanban that visualizes beads/tasks. Not a coding harness or context packer.",
          jobToBeDone: "Visualize OpenCode agent task flow",
          categories: ["observability"],
          capabilities: {},
          relationship: "related",
          closestStackTechnologyId: "caveman",
          relatedStackTechnologyId: "opencode",
          overlapPct: 50,
          recommendation: "IGNORE",
          confidence: 86,
          why: [
            "OpenCode-only satellite dashboard",
            "localhost:3333, not a stack gap",
            "1 star and last push 2026-02-26",
          ],
          reevaluateIf: ["OpenCode ships no native task board and this gains Hive integration"],
          rationale:
            "IGNORE. This visualizes OpenCode work; it does not replace Graft or Langfuse.",
          uniqueCapabilities: ["OpenCode beads Kanban"],
          advantages: ["Live OpenCode session board"],
          disadvantages: ["OpenCode-only", "localhost runtime", "low momentum"],
          switchingCost: "low",
        }),
      },
    );
    expect(result.card.recommendation).toBe("IGNORE");
    expect(result.card.closestStackTechnologyId).toBeNull();
    expect(result.card.relatedStackTechnologyId).toBe("opencode");
    expect(result.card.summary).toMatch(/Kanban/i);
    expect(result.card.rationale).not.toMatch(/Caveman/i);
    expect(result.source).toBe("llm");
  });
});

describe("LLM JSON parsing", () => {
  it("strips fences and drops fake substitutes", () => {
    const parsed = parseStackJudgment(
      extractJsonObject('```json\n{"relationship":"related","closestStackTechnologyId":"caveman","relatedStackTechnologyId":"opencode","overlapPct":50,"recommendation":"IGNORE","summary":"Kanban"}\n```'),
      new Set(["caveman", "opencode"]),
    );
    expect(parsed.closestStackTechnologyId).toBeNull();
    expect(parsed.relatedStackTechnologyId).toBe("opencode");
    expect(parsed.overlapPct).toBe(0);
  });
});

describe("OmniRoute HTTP errors", () => {
  it("includes the provider message instead of a bare status", async () => {
    const { formatOmnirouteHttpError } = await import("../src/analyze-llm.js");
    expect(
      formatOmnirouteHttpError(
        404,
        '{"error":{"message":"No active credentials for provider: minimax","code":"model_not_found"}}',
      ),
    ).toBe("OmniRoute HTTP 404: No active credentials for provider: minimax");
  });
});
