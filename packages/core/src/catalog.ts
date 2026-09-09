import { assessCatalogSnapshot } from "./catalog-assessment.js";
import { ObservatoryError, type CatalogEntry, type CatalogSource } from "./catalog-types.js";
import { fetchGithubSnapshot, parseGithubRepo, searchGithubRepositories } from "./ingest/github.js";
import { getRepository } from "./repository.js";
import type { CategoryId } from "./types.js";

// Coalesce simultaneous intake of the same spelling; SQLite remains the cross-process authority.
const pendingIntakes = new Map<string, Promise<CatalogEntry>>();

export function selectSameJobAlternatives(target: CatalogEntry, candidates: Iterable<CatalogEntry>): CatalogEntry[] {
  if (!target.primaryCategory || target.primaryCategory === "other") return [];
  const seen = new Set([target.id]);
  const alternatives: CatalogEntry[] = [];
  for (const candidate of candidates) {
    if (candidate.primaryCategory !== target.primaryCategory || seen.has(candidate.id)) continue;
    seen.add(candidate.id);
    alternatives.push(candidate);
  }
  return alternatives;
}

export async function ingestRepository(url: string): Promise<CatalogEntry> {
  const parsed = parseGithubRepo(url);
  if (!parsed) throw new ObservatoryError("invalid_github_url", "Enter an HTTPS github.com/owner/repository URL without credentials, query, fragment, or extra path", 400);
  const requestedKey = `${parsed.owner}/${parsed.repo}`;
  const pending = pendingIntakes.get(requestedKey);
  if (pending) return pending;
  const intake = (async () => {
    const repository = getRepository();
    const snapshot = await fetchGithubSnapshot(`https://github.com/${requestedKey}`, process.env.GITHUB_TOKEN);
    const canonicalKey = `${snapshot.owner}/${snapshot.repo}`;
    // Repository numeric identity survives renames/transfers; never join an operator item by display name.
    const previous = repository.findByRepository(canonicalKey) ?? repository.findByRepository(requestedKey) ??
      repository.listEntries().find(entry => entry.facts.github_repository_id?.value === String(snapshot.repositoryId));
    const previousGithubId = previous?.facts.github_repository_id?.value;
    if (previousGithubId && previousGithubId !== String(snapshot.repositoryId)) {
      throw new ObservatoryError("repository_identity_conflict", "This GitHub path now belongs to a different repository. Update the original catalog entry's renamed repository identity before reusing the path.", 409);
    }
    const assessment = await assessCatalogSnapshot(snapshot);
    return repository.saveEntry({ ...assessment, id: previous?.id ?? assessment.id });
  })();
  pendingIntakes.set(requestedKey, intake);
  try {
    return await intake;
  } finally {
    pendingIntakes.delete(requestedKey);
  }
}

export function searchCatalog(query = "", category?: string): CatalogEntry[] {
  const terms = query.trim().toLowerCase().split(/\s+/).filter(Boolean).slice(0, 20);
  return getRepository().listEntries().filter(entry => {
    if (category && entry.primaryCategory !== category && !entry.secondaryCapabilities.includes(category)) return false;
    const searchable = [entry.name, entry.description, entry.repositoryKey ?? "", entry.primaryCategory ?? "",
      ...entry.secondaryCapabilities, ...entry.formFactors, entry.purpose.value ?? ""].join(" ").toLowerCase();
    return terms.every(term => searchable.includes(term));
  }).sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
}

const SEARCH_JOBS: Partial<Record<CategoryId, string>> = {
  "graph-database": '"graph database"',
  "terminal-emulator": '"terminal emulator"',
  "terminal-multiplexer": '"terminal multiplexer"',
  "agent-workspace": '"agent workspace"',
  "coding-harness": '"coding agent"',
  "agent-harness": '"agent framework"',
  memory: '"agent memory"',
  "mcp-server": '"MCP server"',
  interface: '"chat interface"',
  "infrastructure-server": '"infrastructure server"',
  knowledge: '"knowledge management"',
  observability: '"LLM observability"',
  "model-access": '"LLM gateway"',
  sandbox: '"code sandbox"',
  voice: '"text to speech"',
  orchestration: '"workflow orchestration"',
};

export async function discoverCatalogAlternatives(id: string): Promise<CatalogEntry[]> {
  const repository = getRepository();
  let entry = repository.getEntry(id);
  if (!entry) throw new ObservatoryError("not_found", "Unknown catalog entry", 404);
  if (entry.assessmentStatus === "legacy-unverified" && entry.github) entry = await ingestRepository(entry.github);
  if (!entry.primaryCategory || entry.primaryCategory === "other") throw new ObservatoryError("discovery_unavailable", "Establish the repository's primary job before searching for meaningful alternatives", 503);
  const category = entry.primaryCategory;
  const query = `${SEARCH_JOBS[category] ?? `"${category.replace(/-/g, " ")}"`} in:name,description,readme archived:false fork:false`;
  const checkedAt = new Date().toISOString();
  const discoverySource: CatalogSource = {
    id: "alternative-discovery", url: `https://github.com/search?q=${encodeURIComponent(query)}&type=repositories`,
    title: "Same-job GitHub alternative discovery", checkedAt, excerpt: "", status: "available",
  };
  let discovered: string[];
  try {
    discovered = await searchGithubRepositories(query, process.env.GITHUB_TOKEN);
  } catch (error) {
    const current = repository.getEntry(entry.id)!;
    repository.saveEntry({ ...current, sources: [...current.sources.filter(source => source.id !== discoverySource.id), {
      ...discoverySource, status: "unavailable", error: error instanceof Error ? error.message : "GitHub alternative search unavailable",
    }] });
    throw error;
  }
  // Candidates are not assumed equivalents. Reuse checked entries; explicit intake refreshes their evidence.
  const candidates = [...new Set([
    ...(category === "graph-database" ? ["https://github.com/neo4j/neo4j", "https://github.com/falkordb/falkordb"] : []),
    ...discovered,
  ])].filter(url => {
    const parsed = parseGithubRepo(url)!;
    return `${parsed.owner}/${parsed.repo}` !== entry.repositoryKey;
  }).slice(0, 4);
  const researched = await Promise.allSettled(candidates.map(url => {
    const parsed = parseGithubRepo(url)!;
    const known = repository.findByRepository(`${parsed.owner}/${parsed.repo}`);
    return known?.checkedAt && known.assessmentStatus !== "legacy-unverified" ? Promise.resolve(known) : ingestRepository(url);
  }));
  const results: CatalogEntry[] = [];
  const failures: string[] = [];
  for (let index = 0; index < researched.length; index += 1) {
    const result = researched[index];
    if (result.status === "fulfilled") {
      if (result.value.id !== entry.id && result.value.primaryCategory === category) results.push(result.value);
    } else {
      failures.push(`${candidates[index]}: ${result.reason instanceof Error ? result.reason.message : "Research unavailable"}`);
    }
  }
  const current = repository.getEntry(entry.id)!;
  repository.saveEntry({ ...current, sources: [...current.sources.filter(source => source.id !== discoverySource.id), {
    ...discoverySource,
    excerpt: `Searched primary job ${category}. Researched: ${candidates.join(", ") || "no candidates returned"}. Same-job candidates: ${results.map(result => result.repositoryKey).join(", ") || "none established"}. Search relevance is not a recommendation or evidence of drop-in compatibility.`,
    ...(failures.length ? { status: "unavailable" as const, error: `Partial discovery: ${failures.join("; ")}` } : {}),
  }] });
  if (failures.length === candidates.length && failures.length > 0) throw new ObservatoryError("discovery_unavailable", "Candidate repositories could not be researched; consult the entry's alternative-discovery source for errors", 503);
  return [...new Map(results.map(result => [result.id, result])).values()];
}
