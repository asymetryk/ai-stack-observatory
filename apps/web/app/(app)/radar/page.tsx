import { STACK, recommend, techById, CATALOG } from "@ai-stack-observatory/core";
import { RadarPageClient, type RadarEntry } from "@/components/tech-radar";

function ringFor(status: string, recommendation: string) {
  if (status === "Active") return "USE";
  if (status === "Testing" || status === "Evaluating") return "EVALUATE";
  if (status === "Watching") return "WATCH";
  if (status === "Retired" || status === "Replaced") return "RETIRE";
  if (status === "Rejected" || status === "Cancelled") return "IGNORE";
  return recommendation;
}

export default function RadarPage() {
  const entries: RadarEntry[] = [];
  for (const item of STACK) {
    const tech = techById(item.technologyId);
    if (!tech) continue;
    const card = recommend({ candidate: tech, catalog: CATALOG, stack: STACK });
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
