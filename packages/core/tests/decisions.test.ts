import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import * as repositories from "../src/repository.js";
import { buildStackPlan } from "../src/stack-builder.js";
import { compareCatalog } from "../src/comparisons.js";
import { unknownFact, type CatalogEntry } from "../src/catalog-types.js";
import { getWatchlist } from "../src/stack-advice.js";

const repository = repositories.createRepository(":memory:", false);
vi.spyOn(repositories, "getRepository").mockReturnValue(repository);
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

afterAll(() => { vi.restoreAllMocks(); repository.close(); });
function candidate(id: string, category: CatalogEntry["primaryCategory"]): CatalogEntry {
  return { id, repositoryKey: null, github: null, name: id, description: "Documented terminal job", primaryCategory: category,
    secondaryCapabilities: [], formFactors: ["desktop application"],
    purpose: { value: "Terminal job", kind: "documented", sourceIds: ["readme"] }, audience: unknownFact(), license: unknownFact(),
    deployment: unknownFact(), operations: unknownFact(), strengths: [], limitations: [], facts: {},
    sources: [{ id: "readme", url: `https://example.test/${id}`, title: "README", excerpt: "Terminal job", checkedAt: "2026-09-08T10:00:00Z", status: "available" }],
    checkedAt: "2026-09-08T10:00:00Z", assessmentStatus: "metadata-only", revision: 0 };
}
repository.saveEntry(candidate("emulator", "terminal-emulator"));
repository.saveEntry(candidate("multiplexer", "terminal-multiplexer"));

describe("grounded stack decisions", () => {
  it("does not rank distinct terminal jobs as interchangeable or unknown as unsupported", () => {
    const comparison = compareCatalog(["emulator", "multiplexer"]);
    expect(comparison.relationships[0].kind).toBe("complement");
    expect(comparison.relationships[0].rationale.sourceIds).toEqual(expect.arrayContaining(["emulator#readme", "multiplexer#readme"]));
    expect(comparison.criteria.find(criterion => criterion.key === "license")?.values.emulator).toMatchObject({ value: null, kind: "unknown" });
  });

  it("keeps evaluations open but respects an explicit decision closing an old watch status", () => {
    const technologyId = "emulator";
    repository.saveStackItem({ technologyId, status: "Watching", usage: "considering", lane: "toolchain", monthlyCostUsd: null, preference: "", decision: "", updatedAt: "2026-09-08" });
    const decision = { technologyId, rationale: "Evaluate the needed workflow", revisitWhen: ["Workflow requirements change"], basedOnRevision: repository.getEntry(technologyId)!.revision, updatedAt: "2026-09-08" };
    repository.saveDecision({ ...decision, recommendation: "EVALUATE" });
    expect(getWatchlist().map(item => item.technologyId)).toContain(technologyId);
    repository.saveDecision({ ...decision, recommendation: "IGNORE" });
    expect(getWatchlist().map(item => item.technologyId)).not.toContain(technologyId);
  });

  it("does not create a fallback plan when intelligence is unavailable", async () => {
    vi.stubEnv("OMNIROUTE_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const previousPlans = repository.getPlans();
    await expect(buildStackPlan({ goal: "Terminal workspace", constraints: [] })).rejects.toMatchObject({ code: "intelligence_unavailable", status: 503 });
    expect(repository.getPlans()).toEqual(previousPlans);
  });

  it("rejects hallucinated catalog IDs rather than saving a plausible-looking plan", async () => {
    vi.stubEnv("OMNIROUTE_API_KEY", "unit-test-key");
    vi.stubEnv("OMNIROUTE_BASE_URL", "https://intelligence.test/v1");
    const previousPlans = repository.getPlans();
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: JSON.stringify({
      components: [{ technologyId: "invented-tool", required: true, role: "Terminal", reason: "Unverified invented recommendation" }],
      connections: [], unresolvedChoices: [],
    }) } }] })));
    await expect(buildStackPlan({ goal: "Terminal workspace", constraints: [] })).rejects.toMatchObject({ code: "invalid_intelligence_response" });
    expect(repository.getPlans()).toEqual(previousPlans);
  });

  it("offers only unselected same-job catalog alternatives and retains their unresolved review", async () => {
    repository.saveEntry(candidate("backup-emulator", "terminal-emulator"));
    repository.saveEntry(candidate("alternate-emulator", "terminal-emulator"));
    repository.saveEntry(candidate("workspace", "agent-workspace"));
    repository.saveEntry(candidate("unclassified", null));
    repository.saveEntry(candidate("miscellaneous", "other"));
    vi.stubEnv("OMNIROUTE_API_KEY", "unit-test-key");
    vi.stubEnv("OMNIROUTE_BASE_URL", "https://intelligence.test/v1");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(Response.json({ choices: [{ message: { content: JSON.stringify({
      components: [
        { technologyId: "emulator", required: true, role: "Primary terminal", reason: "Documented terminal job" },
        { technologyId: "backup-emulator", required: false, role: "Optional backup terminal", reason: "Inferred backup for the same documented job" },
      ],
      connections: [{ fromId: "emulator", toId: "backup-emulator", kind: "substitute", rationale: {
        value: "Potential same-job backup, not measured interchangeability", kind: "inference", sourceIds: ["emulator#readme", "backup-emulator#readme"],
      } }],
      unresolvedChoices: [],
    }) } }] })));
    const plan = await buildStackPlan({ goal: "Primary and optional backup terminals", constraints: [] });
    expect(plan.components.map(component => component.alternativeIds)).toEqual([["alternate-emulator"], ["alternate-emulator"]]);
    expect(plan.unresolvedChoices).toEqual(expect.arrayContaining([expect.stringContaining("alternate-emulator")]));
    expect(repository.getPlans().find(saved => saved.id === plan.id)).toEqual(plan);
  });
});
