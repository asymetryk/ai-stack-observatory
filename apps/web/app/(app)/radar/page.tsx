import { recommend, techById, CATALOG } from "@ai-stack-observatory/core";
import { RadarPageClient, type RadarEntry } from "@/components/tech-radar";
import { loadLiveStack } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

function ringFor(status: string, recommendation: string) {
  if (status === "Active") return "USE";
  if (status === "Testing" || status === "Evaluating") return "EVALUATE";
  if (status === "Watching") return "WATCH";
  if (status === "Retired" || status === "Replaced") return "RETIRE";
  if (status === "Rejected" || status === "Cancelled") return "IGNORE";
  return recommendation;
}

export default async function RadarPage() {
  const stack = await loadLiveStack();
  const entries: RadarEntry[] = [];
  for (const item of stack) {
    const tech = techById(item.technologyId);
    if (!tech) continue;
    const card = recommend({ candidate: tech, catalog: CATALOG, stack });
    entries.push({
      id: tech.id,
      name: tech.name,
      ring: ringFor(item.status, card.recommendation),
      category: tech.categories[0],
      status: item.status,
      decision: item.decision,
    });
  }

  return <RadarPageClient entries={entries} />;
}
