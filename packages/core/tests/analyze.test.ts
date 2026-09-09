import { afterEach, describe, expect, it, vi } from "vitest";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { parseGithubRepo, fetchGithubSnapshot } from "../src/ingest/github.js";
import { assessCatalogSnapshot } from "../src/catalog-assessment.js";
import { createRepository } from "../src/repository.js";
import { unknownFact, type CatalogEntry } from "../src/catalog-types.js";

const temporary: string[] = [];
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  for (const directory of temporary.splice(0)) rmSync(directory, { recursive: true, force: true });
});

function entry(): CatalogEntry {
  return {
    id: "github:example/graph", repositoryKey: "example/graph", github: "https://github.com/example/graph",
    name: "Graph", description: "Graph database", primaryCategory: "graph-database", secondaryCapabilities: [], formFactors: ["server"],
    purpose: { value: "Graph database", kind: "documented", sourceIds: ["readme"] }, audience: unknownFact(), license: unknownFact(),
    deployment: unknownFact(), operations: unknownFact(), strengths: [], limitations: [], facts: {},
    sources: [{ id: "readme", url: "https://github.com/example/graph/blob/main/README.md", title: "README", checkedAt: "2026-09-08T10:00:00Z", excerpt: "Graph database", status: "available" }],
    checkedAt: "2026-09-08T10:00:00Z", assessmentStatus: "metadata-only", revision: 0,
  };
}

function sourceFetch(input: string | URL | Request): Promise<Response> {
  const url = String(input);
  if (url.endsWith("/repos/example/graph")) return Promise.resolve(Response.json({ id: 42, html_url: "https://github.com/example/graph", default_branch: "main", description: "An object-store-native graph database", license: { spdx_id: "AGPL-3.0" } }));
  if (url.includes("/git/trees/")) return Promise.resolve(Response.json({ tree: [{ type: "blob", path: "cypher-compat.md", size: 150 }] }));
  const compatibility = url.includes("/cypher-compat.md");
  const content = compatibility
    ? "# Cypher compatibility\n\nThe query engine implements a deliberate subset of OpenCypher. Some constructs are not supported."
    : "# Graph\n\nAn object-store-native graph database with S3 durability.\n\nThe server has two independent roles: data nodes and indexers.\n\nIt exposes Bolt and an HTTP API.\n\nOur benchmark claims fast queries; it has not been independently verified.";
  if (url.startsWith("https://raw.githubusercontent.com/")) return Promise.resolve(new Response(content));
  return Promise.resolve(Response.json({ type: "file", encoding: "base64", path: compatibility ? "cypher-compat.md" : "README.md", content: Buffer.from(content).toString("base64") }));
}

describe("GitHub intake boundaries", () => {
  it("canonicalizes repository spellings without accepting disguised hosts or paths", () => {
    expect(parseGithubRepo(" https://GitHub.com/Example/Graph.git/ ")).toEqual({ owner: "example", repo: "graph" });
    for (const url of ["https://github.com.evil.test/a/b", "https://evil.test/github.com/a/b", "https://user:secret@github.com/a/b", "https://github.com/a/../b/c", "https://github.com/a/b/tree/main", "https://github.com/a/%2e%2e", "file:///github.com/a/b"]) {
      expect(parseGithubRepo(url)).toBeNull();
    }
  });

  it("does not forward a GitHub credential across an API redirect", async () => {
    const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 302, headers: { location: "https://attacker.invalid/collect" } }));
    vi.stubGlobal("fetch", fetchMock);
    await expect(fetchGithubSnapshot("https://github.com/example/graph", "test-token")).rejects.toMatchObject({ code: "github_redirect" });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it("retains primary compatibility caveats without turning claims into measurements", async () => {
    vi.stubGlobal("fetch", sourceFetch);
    vi.stubEnv("OMNIROUTE_API_KEY", "");
    vi.stubEnv("OPENAI_API_KEY", "");
    const snapshot = await fetchGithubSnapshot("https://github.com/example/graph");
    const result = await assessCatalogSnapshot(snapshot);
    expect(result.primaryCategory).toBe("graph-database");
    expect(result.sources.find(source => source.title === "cypher-compat.md")?.status).toBe("available");
    expect(result.facts.compatibility.value).toContain("deliberate subset");
    expect(result.facts.compatibility.sourceIds).toContain("doc:cypher-compat.md");
    expect(result.facts.performance.kind).toBe("unknown");
    expect(result.facts.agent_memory.kind).toBe("unknown");
    expect(result.assessmentStatus).toBe("metadata-only");
    expect(result.assessmentError).toBeTruthy();
  });

  it("binds synthesis to exact excerpts and rejects a quote from a different cited source", async () => {
    vi.stubGlobal("fetch", sourceFetch);
    const snapshot = await fetchGithubSnapshot("https://github.com/example/graph");
    vi.stubEnv("OMNIROUTE_API_KEY", "test-key");
    let mismatchedSource = false;
    vi.stubGlobal("fetch", async (_input: unknown, init?: RequestInit) => {
      const request = JSON.parse(String(init?.body));
      const prompt = request.messages[1].content as string;
      const context = JSON.parse(prompt.slice(prompt.indexOf("SOURCE DATA JSON:\n") + "SOURCE DATA JSON:\n".length)) as { quotes: Array<{ id: string; sourceId: string; text: string }> };
      const quote = context.quotes.find(item => item.sourceId === (mismatchedSource ? "doc:cypher-compat.md" : "readme") && item.text.includes(mismatchedSource ? "deliberate subset" : "S3 durability"));
      if (!quote) throw new Error("Expected primary source excerpt is unavailable");
      return Response.json({ choices: [{ message: { content: JSON.stringify({
        primaryCategory: "graph-database", secondaryCapabilities: [], formFactors: ["server"],
        purpose: { value: "Graph storage for object-store-backed queries", kind: "inference", sourceIds: ["readme"], quoteId: quote.id, explanation: "Inferred from the stated storage architecture" },
        audience: unknownFact(), deployment: unknownFact(), operations: unknownFact(),
        strengths: [], limitations: [], facts: {},
      }) } }] });
    });
    const accepted = await assessCatalogSnapshot(snapshot);
    expect(accepted.assessmentStatus).toBe("assessed");
    expect(accepted.purpose.explanation).toContain("An object-store-native graph database with S3 durability.");
    mismatchedSource = true;
    const rejected = await assessCatalogSnapshot(snapshot);
    expect(rejected.assessmentStatus).toBe("metadata-only");
    expect(rejected.purpose.value).not.toBe(accepted.purpose.value);
    expect(rejected.facts.compatibility.value).toContain("deliberate subset");
  });
});

describe("durable catalog and operator decisions", () => {
  it("reuses canonical identity across reopen and keeps independent operator writes", () => {
    const directory = mkdtempSync(join(tmpdir(), "observatory-catalog-"));
    temporary.push(directory);
    const path = join(directory, "catalog.sqlite");
    const first = createRepository(path, false);
    const initial = first.saveEntry(entry());
    first.saveStackItem({ technologyId: initial.id, status: "Watching", usage: "considering", lane: "memory", monthlyCostUsd: null, preference: "Prefer simple operations", decision: "Evaluate query coverage", notes: "Not installed", updatedAt: "2026-09-08T10:01:00Z" });
    first.close();
    const second = createRepository(path, false);
    try {
      const repeated = second.saveEntry({ ...entry(), id: "another-id", repositoryKey: "EXAMPLE/GRAPH", checkedAt: "2026-09-08T11:00:00Z" });
      expect(repeated.id).toBe(initial.id);
      expect(second.listEntries()).toHaveLength(1);
      expect(second.getHistory(initial.id)).toHaveLength(1);
      second.saveDecision({ technologyId: initial.id, recommendation: "WATCH", rationale: "Need the missing query features", revisitWhen: ["Required query features land"], basedOnRevision: repeated.revision, updatedAt: "2026-09-08T11:01:00Z" });
      const changed = second.saveEntry({ ...repeated, license: { value: "AGPL-3.0", kind: "documented", sourceIds: ["readme"] } });
      expect(second.getStack()[0]).toMatchObject({ preference: "Prefer simple operations", usage: "considering", monthlyCostUsd: null });
      expect(second.getDecisions()[0].basedOnRevision).toBeLessThan(changed.revision);
      expect(second.getHistory(initial.id)[0].changes).toContain("license");
    } finally { second.close(); }
  });
});
