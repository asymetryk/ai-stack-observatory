import { getRepository } from "@ai-stack-observatory/core";
import { RadarPageClient, type RadarEntry } from "@/components/tech-radar";

export const dynamic = "force-dynamic";

export default function RadarPage() {
  const repository = getRepository();
  const catalog = repository.listEntries();
  const stack = repository.getStack();
  const decisions = repository.getDecisions();
  const statusRing: Record<string, string> = { Active: "USE", Testing: "EVALUATE", Evaluating: "EVALUATE", Watching: "WATCH", Retired: "RETIRE", Replaced: "REPLACE", Rejected: "IGNORE", Cancelled: "IGNORE" };
  const ids = new Set([...stack.map((item) => item.technologyId), ...decisions.map((decision) => decision.technologyId)]);
  const entries: RadarEntry[] = [];
  for (const id of ids) {
    const entry = catalog.find((candidate) => candidate.id === id);
    if (!entry) continue;
    const item = stack.find((candidate) => candidate.technologyId === id);
    const decision = decisions.find((candidate) => candidate.technologyId === id);
    entries.push({ id, name: entry.name, ring: decision?.recommendation ?? statusRing[item?.status ?? ""] ?? "WATCH", category: entry.primaryCategory ?? "unknown", status: decision?.recommendation ?? item?.status ?? "Decision only", decision: `${decision?.rationale ?? item?.decision ?? "No rationale recorded."}${decision && decision.basedOnRevision !== entry.revision ? ` Revisit needed: decision revision ${decision.basedOnRevision}, current revision ${entry.revision}.` : ""}` });
  }
  return <RadarPageClient entries={entries} />;
}
