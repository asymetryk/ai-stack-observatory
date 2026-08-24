import type { Relationship, Technology } from "../types.js";

export interface LandscapeRecord {
  id?: string;
  name?: string;
  display_name?: string;
  github?: string;
  license?: string;
  sections?: Array<string | { section?: string }>;
  website?: string;
  url?: string;
}

export function mapLandscapeRecord(record: LandscapeRecord): Technology {
  const name = record.display_name || record.name || record.id || "unknown";
  const id = (record.id || name).toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const sectionNames = (record.sections ?? []).map((s) =>
    typeof s === "string" ? s : (s as { section?: string }).section ?? "",
  );
  const categories = sectionNames.some((s) => /memory/i.test(s))
    ? (["memory"] as Technology["categories"])
    : sectionNames.some((s) => /mcp/i.test(s))
      ? (["mcp-server"] as Technology["categories"])
      : (["orchestration"] as Technology["categories"]);
  return {
    id,
    name,
    vendor: name,
    description: `${name} imported from the Agent Infrastructure Landscape.`,
    github: record.github,
    license: record.license,
    website: record.website,
    categories,
    capabilities: {},
    openSource: Boolean(record.license && !/proprietary/i.test(record.license)),
    deployment: "hybrid",
    health: {
      momentum: "medium",
      maturity: "early-growth",
      switchingCost: "medium",
      adoption: "rising",
    },
  };
}

export function mapLandscapeEdges(
  edges: Array<{ source?: string; from?: string; type?: string; rel?: string; target?: string; to?: string }>,
): Relationship[] {
  return edges
    .map((e) => {
      const sourceId = (e.source || e.from || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      const targetId = (e.target || e.to || "").toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (!sourceId || !targetId) return null;
      const raw = (e.type || e.rel || "integrates_with").toLowerCase().replace(/-/g, "_");
      const type = (
        [
          "uses",
          "depends_on",
          "integrates_with",
          "competes_with",
          "replaces",
          "extends",
        ].includes(raw)
          ? raw
          : "integrates_with"
      ) as Relationship["type"];
      return {
        sourceId,
        type,
        targetId,
        confidence: 0.6,
        source: "landscape",
      } satisfies Relationship;
    })
    .filter((e): e is Relationship => Boolean(e));
}

export async function fetchLandscape(url?: string): Promise<{
  technologies: Technology[];
  relationships: Relationship[];
}> {
  const base =
    url ??
    "https://raw.githubusercontent.com/MrPeppersDev/agent-infrastructure-landscape/main/data";
  const [nodesRes, edgesRes] = await Promise.all([
    fetch(`${base}/landscape.json`),
    fetch(`${base}/landscape.edges.json`),
  ]);
  if (!nodesRes.ok) {
    throw new Error(`landscape.json HTTP ${nodesRes.status}`);
  }
  const nodes = (await nodesRes.json()) as
    | LandscapeRecord[]
    | { systems?: LandscapeRecord[]; records?: LandscapeRecord[] };
  const list = Array.isArray(nodes)
    ? nodes
    : (nodes.records ?? nodes.systems ?? []);
  let edges: unknown[] = [];
  if (edgesRes.ok) {
    const raw = await edgesRes.json();
    edges = Array.isArray(raw) ? raw : [];
  }
  return {
    technologies: list.slice(0, 400).map(mapLandscapeRecord),
    relationships: mapLandscapeEdges(edges as never).slice(0, 800),
  };
}
