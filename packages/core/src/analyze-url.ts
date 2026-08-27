import { CATALOG, STACK, techById } from "./demo-store.js";
import {
  judgeAgainstStack,
  type StackJudgment,
} from "./analyze-llm.js";
import {
  fetchGithubSnapshot,
  parseGithubRepo,
  type GithubHealth,
  type GithubSnapshot,
} from "./ingest/github.js";
import { recommend } from "./scoring.js";
import type { CategoryId, RecommendationCard, StackItem, Technology } from "./types.js";
import { notesBrief, type OperatorNote } from "./operator-notes.js";

export interface AnalysisResult {
  url: string;
  tech: Technology;
  card: RecommendationCard;
  snapshot: GithubSnapshot | null;
  source: RecommendationCard["analysisSource"];
  error?: string;
}

function firstReadmeParagraph(readme: string): string {
  const lines = readme
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith("#") && !line.startsWith("!") && !line.startsWith("["));
  return lines[0]?.replace(/[*_`]/g, "") ?? "";
}

export function inferCategoriesFromText(text: string): CategoryId[] {
  const blob = text.toLowerCase();
  const cats: CategoryId[] = [];
  if (/langfuse|observab|tracing|kanban|dashboard|telemetry/.test(blob)) cats.push("observability");
  if (/coding.?harness|coding.?agent|opencode cli|cursor ide|oh-my-pi|ohmypi|\bomp\b/.test(blob)) {
    cats.push("coding-harness");
  }
  if (/agent.?harness|openclaw|hermes/.test(blob)) cats.push("agent-harness");
  if (/\bmcp\b|model context protocol/.test(blob)) cats.push("mcp-server");
  if (/vector.?db|agent memory|mem0|graft/.test(blob)) cats.push("memory");
  if (/context.?pack|context.?compress/.test(blob)) cats.push("context-optimization");
  if (/tailscale|zero.?trust|auth/.test(blob)) cats.push("security");
  if (/sandbox|firecracker/.test(blob)) cats.push("sandbox");
  if (/text.?to.?speech|\btts\b|voice.?clon|elevenlabs|speech synthes/.test(blob)) {
    cats.push("voice");
  }
  return [...new Set(cats)];
}

export function catalogMatchForUrl(url: string): Technology | undefined {
  const parsed = parseGithubRepo(url);
  if (!parsed) return undefined;
  const needle = `${parsed.owner}/${parsed.repo}`.toLowerCase();
  return CATALOG.find((t) => t.github?.toLowerCase().includes(needle));
}

export function technologyFromGithubUrl(url: string, health?: GithubHealth): Technology {
  return technologyFromSnapshot({
    owner: parseGithubRepo(url)?.owner ?? "unknown",
    repo: parseGithubRepo(url)?.repo ?? "unknown",
    htmlUrl: url,
    description: null,
    homepage: null,
    stars: health?.stars ?? 0,
    forks: 0,
    openIssues: health?.openIssues ?? 0,
    pushedAt: health?.pushedAt ?? null,
    license: health?.license ?? null,
    language: null,
    topics: [],
    defaultBranch: null,
    readmeExcerpt: "",
  });
}

export function technologyFromSnapshot(snapshot: GithubSnapshot): Technology {
  const text = [
    snapshot.repo,
    snapshot.description ?? "",
    snapshot.topics.join(" "),
    snapshot.readmeExcerpt,
  ].join(" ");
  const monthsIdle = snapshot.pushedAt
    ? (Date.now() - Date.parse(snapshot.pushedAt)) / (1000 * 60 * 60 * 24 * 30)
    : 99;
  const summary =
    snapshot.description?.trim() ||
    firstReadmeParagraph(snapshot.readmeExcerpt) ||
    `GitHub repository ${snapshot.owner}/${snapshot.repo}`;
  return {
    id: snapshot.repo.toLowerCase(),
    name: snapshot.repo,
    vendor: snapshot.owner,
    description: summary,
    github: snapshot.htmlUrl,
    website: snapshot.homepage ?? undefined,
    license: snapshot.license ?? undefined,
    stars: snapshot.stars,
    lastUpdated: snapshot.pushedAt ?? undefined,
    categories: inferCategoriesFromText(text),
    capabilities: {},
    openSource: true,
    deployment: /localhost|127\.0\.0\.1/.test(snapshot.readmeExcerpt) ? "local" : "hybrid",
    health: {
      momentum: snapshot.stars >= 500 || monthsIdle < 2 ? "medium" : "low",
      maturity: snapshot.stars >= 2000 ? "early-growth" : "nascent",
      switchingCost: "low",
      adoption: monthsIdle > 4 ? "falling" : "stable",
    },
  };
}

export function candidateForAnalysis(url: string, health?: GithubHealth): Technology {
  const viking = techById("viking")!;
  if (!url.trim()) return viking;
  if (/github\.com\/example\/viking/i.test(url)) return viking;
  return catalogMatchForUrl(url) ?? technologyFromGithubUrl(url, health);
}

function cardFromJudgment(
  tech: Technology,
  judgment: StackJudgment,
  stack: StackItem[],
): RecommendationCard {
  const merged: Technology = {
    ...tech,
    description: judgment.summary || tech.description,
    categories: judgment.categories.length ? judgment.categories : tech.categories,
    capabilities: Object.keys(judgment.capabilities).length
      ? judgment.capabilities
      : tech.capabilities,
    health: { ...tech.health, switchingCost: judgment.switchingCost },
  };
  const scored = recommend({ candidate: merged, catalog: CATALOG, stack });
  const substitute = judgment.relationship === "substitute";
  return {
    ...scored,
    technologyId: tech.id,
    recommendation: judgment.recommendation,
    overlapPct: substitute ? judgment.overlapPct : 0,
    closestStackTechnologyId: substitute ? judgment.closestStackTechnologyId : null,
    relatedStackTechnologyId: judgment.relatedStackTechnologyId,
    relationship: judgment.relationship,
    uniqueCapabilities: judgment.uniqueCapabilities.length
      ? judgment.uniqueCapabilities
      : scored.uniqueCapabilities,
    advantages: judgment.advantages.length ? judgment.advantages : scored.advantages,
    disadvantages: judgment.disadvantages.length
      ? judgment.disadvantages
      : scored.disadvantages,
    switchingCost: judgment.switchingCost,
    why: judgment.why.length ? judgment.why : scored.why,
    reevaluateIf: judgment.reevaluateIf.length ? judgment.reevaluateIf : scored.reevaluateIf,
    confidence: judgment.confidence,
    rationale: judgment.rationale,
    summary: judgment.summary,
    jobToBeDone: judgment.jobToBeDone,
    analysisSource: "llm",
  };
}

export async function analyzeRepository(
  url: string,
  opts: {
    githubToken?: string;
    stack?: StackItem[];
    notes?: OperatorNote[];
    fetchSnapshot?: (url: string) => Promise<GithubSnapshot>;
    judge?: (snapshot: GithubSnapshot, tech: Technology) => Promise<StackJudgment | null>;
  } = {},
): Promise<AnalysisResult> {
  const stack = opts.stack ?? STACK;
  const notes = opts.notes ?? [];
  const trimmed = url.trim();
  if (!trimmed || /github\.com\/example\/viking/i.test(trimmed)) {
    const tech = techById("viking")!;
    return {
      url: trimmed || "https://github.com/example/viking",
      tech,
      card: recommend({ candidate: tech, catalog: CATALOG, stack }),
      snapshot: null,
      source: "fixture",
    };
  }

  const catalogHit = catalogMatchForUrl(trimmed);
  if (catalogHit) {
    return {
      url: trimmed,
      tech: catalogHit,
      card: recommend({ candidate: catalogHit, catalog: CATALOG, stack }),
      snapshot: null,
      source: "catalog",
    };
  }

  let snapshot: GithubSnapshot;
  try {
    snapshot = opts.fetchSnapshot
      ? await opts.fetchSnapshot(trimmed)
      : await fetchGithubSnapshot(trimmed, opts.githubToken ?? process.env.GITHUB_TOKEN);
  } catch (err) {
    const tech = technologyFromGithubUrl(trimmed);
    return {
      url: trimmed,
      tech,
      card: recommend({ candidate: tech, catalog: CATALOG, stack }),
      snapshot: null,
      source: "github",
      error: err instanceof Error ? err.message : "GitHub fetch failed",
    };
  }

  const tech = technologyFromSnapshot(snapshot);
  try {
    const judgment = opts.judge
      ? await opts.judge(snapshot, tech)
      : await judgeAgainstStack({
          snapshot,
          catalog: CATALOG,
          stack,
          notes: notesBrief(notes),
        });
    if (judgment) {
      return {
        url: trimmed,
        tech: { ...tech, description: judgment.summary || tech.description },
        card: cardFromJudgment(tech, judgment, stack),
        snapshot,
        source: "llm",
      };
    }
  } catch (err) {
    const card = recommend({ candidate: tech, catalog: CATALOG, stack });
    return {
      url: trimmed,
      tech,
      card: { ...card, summary: tech.description, analysisSource: "github" },
      snapshot,
      source: "github",
      error: err instanceof Error ? err.message : "LLM judgment failed",
    };
  }

  const card = recommend({ candidate: tech, catalog: CATALOG, stack });
  return {
    url: trimmed,
    tech,
    card: { ...card, summary: tech.description, analysisSource: "github" },
    snapshot,
    source: "github",
  };
}
