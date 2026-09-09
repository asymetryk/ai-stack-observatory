import { discoverCatalogAlternatives, selectSameJobAlternatives } from "./catalog.js";
import { getRepository } from "./repository.js";
import {
  ObservatoryError,
  unknownFact,
  type AlternativeResult,
  type CatalogEntry,
  type CatalogRelationship,
  type ComparisonResult,
  type EvidenceFact,
} from "./catalog-types.js";

const commonCriteria = [
  ["purpose", "Primary job"],
  ["audience", "Intended audience"],
  ["license", "License"],
  ["deployment", "Deployment"],
  ["operations", "Operational considerations"],
] as const;

const jobCriteria: Record<string, Array<[string, string]>> = {
  "graph-database": [
    ["query_language", "Query language"],
    ["compatibility", "Compatibility and migration limits"],
    ["protocols", "Client protocols"],
    ["storage_architecture", "Storage and durability architecture"],
    ["performance", "Performance evidence"],
  ],
  "coding-harness": [["model_support", "Model support"], ["tool_integration", "Tool integration"], ["execution_isolation", "Execution isolation"]],
  "agent-harness": [["model_support", "Model support"], ["orchestration", "Agent orchestration"], ["execution_isolation", "Execution isolation"]],
  "mcp-server": [["tools", "Exposed tools"], ["transport", "Transport"], ["authentication", "Authentication"]],
  "terminal-emulator": [["platform_support", "Platforms"], ["terminal_protocols", "Terminal protocols"], ["session_management", "Session management"]],
  "terminal-multiplexer": [["platform_support", "Platforms"], ["session_management", "Session management"], ["remote_sessions", "Remote sessions"]],
  "agent-workspace": [["platform_support", "Platforms"], ["agent_integration", "Agent integration"], ["session_management", "Session management"]],
  memory: [["persistence", "Persistence"], ["retrieval", "Retrieval"], ["integrations", "Integrations"]],
  knowledge: [["persistence", "Persistence"], ["retrieval", "Retrieval"], ["integrations", "Integrations"]],
};

const normalize = (value: string) => value.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "");

function citedFact(entry: CatalogEntry, fact: EvidenceFact | undefined): EvidenceFact {
  if (!fact || fact.kind === "unknown" || fact.value === null) return fact ?? unknownFact();
  const available = new Set(entry.sources.filter(source => source.status === "available").map(source => source.id));
  const sourceIds = fact.sourceIds.filter(id => available.has(id));
  if ((fact.kind === "documented" || fact.kind === "measured") && sourceIds.length === 0) {
    return unknownFact("This claim has no available checked source; it is not verified comparison evidence.");
  }
  return { ...fact, sourceIds };
}

function entryFact(entry: CatalogEntry, key: string): EvidenceFact {
  const common = commonCriteria.find(([field]) => field === key);
  if (common) return citedFact(entry, entry[common[0]]);
  const fact = Object.entries(entry.facts).find(([field]) => normalize(field) === key)?.[1];
  return citedFact(entry, fact);
}

function classificationSources(entry: CatalogEntry): string[] {
  const facts = [entry.purpose, entry.facts.classification].filter((fact): fact is EvidenceFact => fact !== undefined);
  return [...new Set(facts.flatMap(fact => citedFact(entry, fact).sourceIds.map(id => `${entry.id}#${id}`)))];
}

function dependencyFact(from: CatalogEntry, to: CatalogEntry): EvidenceFact | undefined {
  const names = [to.id, to.repositoryKey, to.name].filter((name): name is string => name !== null && name.length >= 3).map(normalize);
  return Object.entries(from.facts).filter(([key]) => /^(dependencies|dependency|requires|runtime_dependencies)$/.test(normalize(key)))
    .map(([, fact]) => citedFact(from, fact))
    .find(fact => (fact.kind === "documented" || fact.kind === "measured") &&
      (fact.value ?? "").split(/[,;\n]|\band\b/i).some(value => names.includes(normalize(value))));
}

/** A potential substitute is not a claim of wire compatibility or a migration recommendation. */
export function describeRelationship(from: CatalogEntry, to: CatalogEntry): CatalogRelationship {
  const dependency = dependencyFact(from, to);
  if (dependency) return {
    fromId: from.id, toId: to.id, kind: "dependency",
    rationale: { ...dependency, sourceIds: dependency.sourceIds.map(id => `${from.id}#${id}`), value: `${from.name} documents ${to.name} as a dependency: ${dependency.value}` },
  };
  const sourceIds = [...new Set([...classificationSources(from), ...classificationSources(to)])];
  const sameJob = from.primaryCategory !== null && from.primaryCategory !== "other" && from.primaryCategory === to.primaryCategory;
  const differentForms = from.formFactors.length > 0 && to.formFactors.length > 0 && !from.formFactors.some(form => to.formFactors.includes(form));
  if (sameJob) return {
    fromId: from.id, toId: to.id, kind: differentForms ? "related" : "substitute",
    rationale: {
      value: differentForms
        ? `Both address ${from.primaryCategory}, but their recorded forms differ (${from.formFactors.join(", ")} versus ${to.formFactors.join(", ")}). They are same-job candidates, not assumed interchangeable.`
        : `Both are classified for ${from.primaryCategory}; this makes ${to.name} a potential same-job substitute, not a proven drop-in replacement. Check compatibility, deployment and migration constraints.`,
      kind: "inference", sourceIds,
      explanation: "Relationship inferred from catalog classification, not a measured overlap score or universal ranking.",
    },
  };
  const jobs = [from.primaryCategory, to.primaryCategory];
  const terminalJobs: Record<string, true> = { "terminal-emulator": true, "terminal-multiplexer": true, "agent-workspace": true };
  const complementary = jobs.every(job => job !== null && terminalJobs[job]) ||
    (jobs.includes("coding-harness") && jobs.some(job => job === "context-optimization" || job === "mcp-server" || job === "agent-workspace")) ||
    (jobs.includes("memory") && jobs.includes("graph-database"));
  const shared = from.secondaryCapabilities.filter(capability => to.secondaryCapabilities.includes(capability));
  return {
    fromId: from.id, toId: to.id, kind: complementary ? "complement" : "related",
    rationale: {
      value: complementary
        ? `${from.name} (${from.primaryCategory}) and ${to.name} (${to.primaryCategory}) serve distinct jobs that may be combined. Actual integration and required adapters are not established by this classification.`
        : shared.length
          ? `Shared secondary capabilities: ${shared.join(", ")}. Different or unconfirmed primary jobs do not establish substitutability or a dependency.`
          : "A substitute, complement or dependency relationship is not established by the checked catalog evidence.",
      kind: complementary || shared.length ? "inference" : "unknown", sourceIds,
      explanation: "A shared protocol, such as Bolt or MCP, does not establish feature compatibility.",
    },
  };
}

export function compareCatalog(ids: string[]): ComparisonResult {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== "string" || !id.trim())) {
    throw new ObservatoryError("invalid_comparison", "Provide catalog IDs as non-empty strings.");
  }
  const unique = [...new Set(ids.map(id => id.trim()))];
  if (unique.length < 2 || unique.length > 6) throw new ObservatoryError("invalid_comparison", "Compare between two and six distinct catalog entries.");
  const repository = getRepository();
  const entries = unique.map(id => {
    const entry = repository.getEntry(id);
    if (!entry) throw new ObservatoryError("not_found", `Unknown catalog entry: ${id}`, 404);
    return entry;
  });
  const criteria = new Map<string, string>(commonCriteria);
  for (const entry of entries) {
    for (const [key, label] of jobCriteria[entry.primaryCategory ?? ""] ?? []) criteria.set(key, label);
    for (const key of Object.keys(entry.facts)) {
      const normalized = normalize(key);
      if (normalized === "github_repository_id") continue;
      if (!criteria.has(normalized)) criteria.set(normalized, key.replace(/[_-]/g, " "));
    }
  }
  const relationships: CatalogRelationship[] = [];
  for (let i = 0; i < entries.length; i++) {
    for (let j = i + 1; j < entries.length; j++) {
      const forward = describeRelationship(entries[i]!, entries[j]!);
      const reverse = describeRelationship(entries[j]!, entries[i]!);
      relationships.push(reverse.kind === "dependency" && forward.kind !== "dependency" ? reverse : forward);
    }
  }
  const caveats = [
    "Unknown means the checked sources do not establish the fact; it does not mean unsupported.",
    "Documented claims are not independent measurements. Shared categories or protocols are not proof of drop-in compatibility.",
    "This general comparison does not apply the operator's preferences or rank tools universally.",
  ];
  if (new Set(entries.map(entry => entry.primaryCategory)).size > 1) caveats.push("These entries have different primary jobs. Some criteria are not directly comparable; review the relationship rationale.");
  for (const entry of entries) {
    if (entry.assessmentStatus !== "assessed") caveats.push(`${entry.name}: ${entry.assessmentStatus}; primary documentation assessment is incomplete.`);
    if (entry.assessmentError) caveats.push(`${entry.name}: ${entry.assessmentError}`);
  }
  return {
    entries,
    criteria: [...criteria].map(([key, label]) => ({ key, label, values: Object.fromEntries(entries.map(entry => [entry.id, entryFact(entry, key)])) })),
    relationships, caveats,
  };
}

export async function findAlternatives(id: string): Promise<AlternativeResult[]> {
  const repository = getRepository();
  const target = repository.getEntry(id);
  if (!target) throw new ObservatoryError("not_found", `Unknown catalog entry: ${id}`, 404);
  const discovered = await discoverCatalogAlternatives(id);
  const current = repository.getEntry(id) ?? target;
  return selectSameJobAlternatives(current, discovered)
    .map(entry => ({ entry, relationship: describeRelationship(current, entry) }));
}
