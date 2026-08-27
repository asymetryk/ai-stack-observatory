import type { GithubSnapshot } from "./ingest/github.js";
import type {
  AnalysisRelationship,
  CapabilityId,
  CapabilitySupport,
  CategoryId,
  Recommendation,
  StackItem,
  Technology,
} from "./types.js";

const ANALYSIS_RELATIONSHIPS: AnalysisRelationship[] = [
  "substitute",
  "related",
  "unrelated",
  "already-have",
];

export interface StackJudgment {
  summary: string;
  jobToBeDone: string;
  categories: CategoryId[];
  capabilities: Partial<Record<CapabilityId, CapabilitySupport>>;
  relationship: AnalysisRelationship;
  closestStackTechnologyId: string | null;
  relatedStackTechnologyId: string | null;
  overlapPct: number;
  recommendation: Recommendation;
  confidence: number;
  why: string[];
  reevaluateIf: string[];
  rationale: string;
  uniqueCapabilities: string[];
  advantages: string[];
  disadvantages: string[];
  switchingCost: "low" | "medium" | "high";
}

const CATEGORIES: CategoryId[] = [
  "model",
  "model-access",
  "coding-harness",
  "agent-harness",
  "memory",
  "context-optimization",
  "protocol",
  "mcp-server",
  "skill",
  "cli",
  "observability",
  "communication",
  "sandbox",
  "security",
  "orchestration",
  "tracker",
  "secrets",
  "host",
  "knowledge",
  "voice",
];

const RECS: Recommendation[] = [
  "USE",
  "EVALUATE",
  "WATCH",
  "IGNORE",
  "REPLACE",
  "RETIRE",
];

export function extractJsonObject(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = (fenced?.[1] ?? text).trim();
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("LLM response was not JSON");
  return JSON.parse(raw.slice(start, end + 1)) as unknown;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

function asStringList(value: unknown, limit = 8): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, limit);
}

function asInt(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, Math.round(n)));
}

export function parseStackJudgment(raw: unknown, stackIds: Set<string>): StackJudgment {
  const obj = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const relationshipRaw = asString(obj.relationship, "unrelated");
  const relationship = ANALYSIS_RELATIONSHIPS.includes(relationshipRaw as AnalysisRelationship)
    ? (relationshipRaw as AnalysisRelationship)
    : "unrelated";
  const recRaw = asString(obj.recommendation, "IGNORE").toUpperCase();
  const recommendation = RECS.includes(recRaw as Recommendation)
    ? (recRaw as Recommendation)
    : "IGNORE";
  const categories = asStringList(obj.categories, 4).filter((c): c is CategoryId =>
    CATEGORIES.includes(c as CategoryId),
  );
  const closest = asString(obj.closestStackTechnologyId) || null;
  const related = asString(obj.relatedStackTechnologyId) || null;
  const switchingRaw = asString(obj.switchingCost, "low");
  return {
    summary: asString(obj.summary, "GitHub repository with no usable description."),
    jobToBeDone: asString(obj.jobToBeDone),
    categories,
    capabilities:
      obj.capabilities && typeof obj.capabilities === "object"
        ? (obj.capabilities as StackJudgment["capabilities"])
        : {},
    relationship,
    closestStackTechnologyId:
      relationship === "substitute" && closest && stackIds.has(closest) ? closest : null,
    relatedStackTechnologyId: related && stackIds.has(related) ? related : null,
    overlapPct: relationship === "substitute" ? asInt(obj.overlapPct, 0, 0, 100) : 0,
    recommendation,
    confidence: asInt(obj.confidence, 70, 0, 100),
    why: asStringList(obj.why, 8),
    reevaluateIf: asStringList(obj.reevaluateIf, 6),
    rationale: asString(obj.rationale, `${recommendation}.`),
    uniqueCapabilities: asStringList(obj.uniqueCapabilities, 8),
    advantages: asStringList(obj.advantages, 6),
    disadvantages: asStringList(obj.disadvantages, 6),
    switchingCost:
      switchingRaw === "medium" || switchingRaw === "high" ? switchingRaw : "low",
  };
}

export function stackBrief(catalog: Technology[], stack: StackItem[]): string {
  return stack
    .map((item) => {
      const tech = catalog.find((t) => t.id === item.technologyId);
      const name = tech?.name ?? item.technologyId;
      const cats = tech?.categories.join(",") ?? "";
      return `${item.technologyId} | ${name} | ${item.status} | ${cats} | ${item.decision}`;
    })
    .join("\n");
}

export function buildJudgePrompt(snapshot: GithubSnapshot, stack: string, notes = ""): string {
  return `You are AI Stack Observatory. Decide whether this GitHub project is worth attention versus the operator's actual stack.

Return JSON only with this shape:
{
  "summary": "2-4 sentences: what it actually is, from the README",
  "jobToBeDone": "short job description",
  "categories": ["observability"],
  "capabilities": {},
  "relationship": "substitute" | "related" | "unrelated" | "already-have",
  "closestStackTechnologyId": "catalog id or null",
  "relatedStackTechnologyId": "catalog id or null",
  "overlapPct": 0,
  "recommendation": "USE" | "EVALUATE" | "WATCH" | "IGNORE" | "REPLACE" | "RETIRE",
  "confidence": 80,
  "why": ["concrete reasons"],
  "reevaluateIf": ["triggers"],
  "rationale": "one paragraph recommendation",
  "uniqueCapabilities": [],
  "advantages": [],
  "disadvantages": [],
  "switchingCost": "low" | "medium" | "high"
}

Rules:
- Judge from the GitHub snapshot. Do not invent stars, integrations, or features absent from README/metadata.
- closestStackTechnologyId only if it does the SAME job (a substitute). A plugin, theme, or dashboard FOR a stack tool is related, not a substitute.
- If relationship is not substitute, closestStackTechnologyId must be null and overlapPct must be 0.
- Do not pick a closest match from generic flags like API/CLI. Caveman is context packing; do not attach unrelated repos to it.
- Honor stack statuses. Retired/Replaced/Rejected items are decided — do not recommend re-adding them unless the decision note's gap is newly true.
- OPERATOR NOTES are durable operator intent. When they conflict with a generic overlay hint, the notes win.
- IGNORE satellites of tools already Active unless they fill a proven gap the stack lacks.
- WATCH needs a plausible path into the stack plus some signal (activity, unique capability, or a named gap). A 1-star localhost companion of an owned tool is IGNORE, not WATCH.
- Operator constraints: no Mac-local UAT (K3s/TrueNAS instead). Hive is collab, not Slack/Discord/Zulip. OmniRoute is the router, not OpenRouter. AgentVault is agent memory; Graft is a repo graph. Phoenix is traces, not Langfuse. Coding harnesses (Cursor, Codex, OpenCode, Antigravity, Ohmypi, cmux) are how the operator writes code. Prefer cmux + Ohmypi over Comet/Zeron for coding-agent session control. Agentic runtimes (agentworkforce-runtime) run named personas for non-coding work — do not treat a coding TUI as a persona harness. Hermes/OpenClaw are retired/replaced. ElevenLabs is owned TTS; MiniMax speech is a fallback, not a second TTS product.

STACK (id | name | status | categories | description):
${stack}

OPERATOR NOTES (durable intent — honor these in the recommendation):
${notes || "(none yet)"}

GITHUB:
${JSON.stringify(
  {
    repo: `${snapshot.owner}/${snapshot.repo}`,
    url: snapshot.htmlUrl,
    description: snapshot.description,
    homepage: snapshot.homepage,
    stars: snapshot.stars,
    forks: snapshot.forks,
    language: snapshot.language,
    license: snapshot.license,
    topics: snapshot.topics,
    pushedAt: snapshot.pushedAt,
    openIssues: snapshot.openIssues,
    readmeExcerpt: snapshot.readmeExcerpt,
  },
  null,
  2,
)}`;
}

export function omnirouteConfig(): { baseUrl: string; apiKey: string; model: string } | null {
  const apiKey = (process.env.OMNIROUTE_API_KEY ?? process.env.OPENAI_API_KEY ?? "").trim();
  if (!apiKey) return null;
  const baseUrl = (process.env.OMNIROUTE_BASE_URL ?? "http://192.168.68.51:20129/v1").replace(
    /\/+$/,
    "",
  );
  return {
    baseUrl,
    apiKey,
    model: (process.env.OMNIROUTE_MODEL ?? "minimax/MiniMax-M3").trim(),
  };
}

export function formatOmnirouteHttpError(status: number, body: string): string {
  let detail = "";
  try {
    const parsed = JSON.parse(body) as { error?: { message?: string }; message?: string };
    detail = parsed.error?.message ?? parsed.message ?? "";
  } catch {
    detail = body;
  }
  detail = detail.replace(/\s+/g, " ").trim().slice(0, 180);
  return detail ? `OmniRoute HTTP ${status}: ${detail}` : `OmniRoute HTTP ${status}`;
}

export async function judgeAgainstStack(opts: {
  snapshot: GithubSnapshot;
  catalog: Technology[];
  stack: StackItem[];
  notes?: string;
  fetchImpl?: typeof fetch;
}): Promise<StackJudgment | null> {
  const cfg = omnirouteConfig();
  if (!cfg) return null;
  const prompt = buildJudgePrompt(opts.snapshot, stackBrief(opts.catalog, opts.stack), opts.notes);
  const fetchImpl = opts.fetchImpl ?? fetch;
  const res = await fetchImpl(`${cfg.baseUrl}/chat/completions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: cfg.model,
      stream: false,
      temperature: 0.1,
      messages: [
        {
          role: "system",
          content: "You compare GitHub projects to an owned AI stack. JSON only.",
        },
        { role: "user", content: prompt },
      ],
    }),
    signal: AbortSignal.timeout(45_000),
  });
  if (!res.ok) {
    throw new Error(formatOmnirouteHttpError(res.status, await res.text()));
  }
  const body = (await res.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const content = body.choices?.[0]?.message?.content;
  if (!content) throw new Error("OmniRoute returned empty content");
  const stackIds = new Set(opts.stack.map((s) => s.technologyId));
  return parseStackJudgment(extractJsonObject(content), stackIds);
}
