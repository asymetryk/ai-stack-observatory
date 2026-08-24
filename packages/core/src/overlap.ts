import type { StackItem, Technology } from "./types.js";
import { overlapPct } from "./scoring.js";

export interface OverlapCluster {
  technologyIds: string[];
  sharedPct: number;
  differentiators: Record<string, string>;
}

export function detectOverlapClusters(
  catalog: Technology[],
  stack: StackItem[],
): OverlapCluster[] {
  const activeIds = stack
    .filter((s) => s.status === "Active" || s.status === "Testing")
    .map((s) => s.technologyId);
  const techs = activeIds
    .map((id) => catalog.find((t) => t.id === id))
    .filter((t): t is Technology => Boolean(t));

  const clusters: OverlapCluster[] = [];
  const seen = new Set<string>();

  for (const category of new Set(techs.flatMap((t) => t.categories))) {
    const group = techs.filter((t) => t.categories.includes(category));
    if (group.length < 2) continue;
    const key = group
      .map((t) => t.id)
      .sort()
      .join("|");
    if (seen.has(key)) continue;
    seen.add(key);
    const pairs: number[] = [];
    for (let i = 0; i < group.length; i++) {
      for (let j = i + 1; j < group.length; j++) {
        pairs.push(overlapPct(group[i], group[j]));
      }
    }
    const sharedPct = Math.round(pairs.reduce((a, b) => a + b, 0) / pairs.length);
    if (sharedPct < 55) continue;
    const differentiators: Record<string, string> = {};
    for (const t of group) {
      differentiators[t.id] = t.description.split(".")[0];
    }
    clusters.push({
      technologyIds: group.map((t) => t.id),
      sharedPct,
      differentiators,
    });
  }

  return clusters.sort((a, b) => b.sharedPct - a.sharedPct);
}
