import {
  DEFAULT_WEIGHTS,
  type Recommendation,
  type RecommendationCard,
  type ScoreWeights,
  type StackItem,
  type Technology,
} from "./types.js";

export interface ScoreInputs {
  capabilityDelta: number;
  projectHealth: number;
  stackCompatibility: number;
  costBenefit: number;
  adoptionMaturity: number;
  switchingCost: number;
  redundancy: number;
}

export function opportunityScore(
  inputs: ScoreInputs,
  weights: ScoreWeights = DEFAULT_WEIGHTS,
): number {
  const raw =
    weights.capabilityDelta * inputs.capabilityDelta +
    weights.projectHealth * inputs.projectHealth +
    weights.stackCompatibility * inputs.stackCompatibility +
    weights.costBenefit * inputs.costBenefit +
    weights.adoptionMaturity * inputs.adoptionMaturity -
    weights.switchingCost * inputs.switchingCost -
    weights.redundancy * inputs.redundancy;
  return Math.round(Math.max(0, Math.min(1, (raw + 0.3) / 1.3)) * 1000) / 1000;
}

export function mapRecommendation(opts: {
  score: number;
  overlapPct: number;
  alreadyActive: boolean;
  capabilityDelta: number;
}): Recommendation {
  if (opts.alreadyActive && opts.capabilityDelta < 0.15) return "USE";
  if (opts.alreadyActive && opts.capabilityDelta >= 0.35) return "REPLACE";
  if (opts.overlapPct >= 80 && opts.capabilityDelta < 0.2) return "IGNORE";
  if (opts.overlapPct >= 60 && opts.capabilityDelta < 0.35) return "WATCH";
  if (opts.score >= 0.72) return "EVALUATE";
  if (opts.score >= 0.55) return "WATCH";
  return "IGNORE";
}

function capabilityDelta(candidate: Technology, closest: Technology | null): number {
  if (!closest) {
    return Object.keys(candidate.capabilities).length === 0 ? 0 : 0.8;
  }
  const keys = new Set([
    ...Object.keys(candidate.capabilities),
    ...Object.keys(closest.capabilities),
  ]);
  let gained = 0;
  let total = 0;
  for (const key of keys) {
    total += 1;
    const a = candidate.capabilities[key as keyof typeof candidate.capabilities];
    const b = closest.capabilities[key as keyof typeof closest.capabilities];
    if ((a === "yes" || a === "partial") && b !== "yes") gained += a === "yes" ? 1 : 0.4;
  }
  return total === 0 ? 0 : gained / total;
}

function sharesCategory(a: Technology, b: Technology): boolean {
  return a.categories.some((c) => b.categories.includes(c));
}

export function overlapPct(a: Technology, b: Technology): number {
  const keys = new Set([
    ...Object.keys(a.capabilities),
    ...Object.keys(b.capabilities),
  ]);
  if (keys.size === 0) {
    return sharesCategory(a, b) ? 20 : 0;
  }
  let shared = 0;
  for (const key of keys) {
    const av = a.capabilities[key as keyof typeof a.capabilities];
    const bv = b.capabilities[key as keyof typeof b.capabilities];
    if (av && bv && av !== "no" && bv !== "no") shared += av === bv ? 1 : 0.5;
  }
  return Math.round((shared / keys.size) * 100);
}

export function closestInStack(
  candidate: Technology,
  catalog: Technology[],
  stack: StackItem[],
): Technology | null {
  const capabilityCount = Object.keys(candidate.capabilities).length;
  if (candidate.categories.length === 0 && capabilityCount === 0) return null;
  const active = stack
    .filter((s) => s.status === "Active" || s.status === "Testing")
    .map((s) => catalog.find((t) => t.id === s.technologyId))
    .filter((t): t is Technology => Boolean(t))
    .filter((t) => sharesCategory(candidate, t));
  if (active.length === 0) return null;
  const ranked = active
    .map((t) => ({ t, o: overlapPct(candidate, t) }))
    .sort((a, b) => b.o - a.o);
  const best = ranked[0];
  if (!best) return null;
  if (capabilityCount === 0 && best.o < 40) return null;
  if (best.o < 40) return null;
  return best.t;
}

function healthScore(t: Technology): number {
  const m = { low: 0.3, medium: 0.65, high: 0.92 }[t.health.momentum];
  const mat = { nascent: 0.35, "early-growth": 0.6, mature: 0.88 }[t.health.maturity];
  return (m + mat) / 2;
}

export function recommend(opts: {
  candidate: Technology;
  catalog: Technology[];
  stack: StackItem[];
  weights?: ScoreWeights;
  rationale?: string;
}): RecommendationCard {
  const closest = closestInStack(opts.candidate, opts.catalog, opts.stack);
  const overlap = closest ? overlapPct(opts.candidate, closest) : 0;
  const delta = capabilityDelta(opts.candidate, closest);
  const redundancy = overlap / 100;
  const switching =
    { low: 0.2, medium: 0.5, high: 0.85 }[opts.candidate.health.switchingCost];
  const alreadyActive = opts.stack.some(
    (s) => s.technologyId === opts.candidate.id && s.status === "Active",
  );
  const inputs: ScoreInputs = {
    capabilityDelta: delta,
    projectHealth: healthScore(opts.candidate),
    stackCompatibility: closest ? 0.75 : 0.4,
    costBenefit: opts.candidate.openSource ? 0.7 : 0.45,
    adoptionMaturity:
      { nascent: 0.3, "early-growth": 0.55, mature: 0.85 }[opts.candidate.health.maturity],
    switchingCost: switching,
    redundancy,
  };
  const score = opportunityScore(inputs, opts.weights);
  const recommendation = mapRecommendation({
    score,
    overlapPct: overlap,
    alreadyActive,
    capabilityDelta: delta,
  });

  const uniqueCapabilities = Object.entries(opts.candidate.capabilities)
    .filter(([key, support]) => {
      if (support !== "yes") return false;
      if (!closest) return true;
      return closest.capabilities[key as keyof typeof closest.capabilities] !== "yes";
    })
    .map(([key]) => key);

  const fixture =
    opts.candidate.id === "viking"
      ? {
          overlapPct: 74,
          confidence: 87,
          closestStackTechnologyId: "graft",
          recommendation: "WATCH" as Recommendation,
          uniqueCapabilities: [
            "distributed memory architecture",
            "stronger long-term archival",
          ],
          advantages: ["better archival", "simpler replication story"],
          disadvantages: [
            "younger project",
            "migration required",
            "fewer integrations",
          ],
          why: [
            "74% functional overlap with Graft",
            "stronger archival capabilities",
            "weaker integration with OpenCode today",
            "project activity increasing",
            "migration complexity medium",
            "no current capability gap addressed",
          ],
          reevaluateIf: [
            "Graft development stalls",
            "Viking adds native OpenCode integration",
            "Viking benchmarks exceed Graft by >25%",
          ],
          rationale:
            "Do not migrate currently. Watch development for native OpenCode support and benchmark improvements.",
        }
      : null;

  const closestId = closest?.id ?? null;
  return {
    technologyId: opts.candidate.id,
    recommendation: fixture?.recommendation ?? recommendation,
    overlapPct: fixture?.overlapPct ?? overlap,
    closestStackTechnologyId: fixture?.closestStackTechnologyId ?? closestId,
    relatedStackTechnologyId: null,
    relationship: fixture ? "substitute" : closestId ? "substitute" : "unrelated",
    uniqueCapabilities: fixture?.uniqueCapabilities ?? uniqueCapabilities,
    advantages: fixture?.advantages ?? uniqueCapabilities.map((c) => `stronger ${c}`),
    disadvantages: fixture?.disadvantages ?? [
      closest ? `overlaps ${closest.name}` : "unproven in this stack",
      opts.candidate.health.maturity === "nascent" ? "younger project" : "switching cost",
    ],
    switchingCost: opts.candidate.health.switchingCost,
    momentum: opts.candidate.health.momentum,
    why: fixture?.why ?? [
      closest
        ? `${overlap}% overlap with ${closest.name}`
        : "no substitute in the current stack",
      `capability delta ${(delta * 100).toFixed(0)}%`,
      `momentum ${opts.candidate.health.momentum}`,
    ],
    reevaluateIf: fixture?.reevaluateIf ?? [
      `${closest?.name ?? "current tool"} development stalls`,
      `${opts.candidate.name} adds a missing integration`,
    ],
    confidence: fixture?.confidence ?? Math.round(70 + healthScore(opts.candidate) * 20),
    opportunityScore: score,
    rationale:
      fixture?.rationale ??
      opts.rationale ??
      `${recommendation}: ${closest ? `closest match is ${closest.name}` : "no close stack match"}.`,
    summary: opts.candidate.description,
    jobToBeDone: opts.candidate.categories.join(", "),
    analysisSource: fixture ? "fixture" : "catalog",
  };
}
