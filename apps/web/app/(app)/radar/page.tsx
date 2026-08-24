import { CATALOG, STACK, recommend } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";
import { TechRadar } from "@/components/tech-radar";

export default function RadarPage() {
  const entries = CATALOG.map((tech) => {
    const stack = STACK.find((s) => s.technologyId === tech.id);
    const card = recommend({ candidate: tech, catalog: CATALOG, stack: STACK });
    const ring = stack?.status === "Active" ? "USE" : card.recommendation;
    return { id: tech.id, name: tech.name, ring, category: tech.categories[0] };
  });

  return (
    <AppShell current="/radar">
      <h1 className="text-xl font-semibold">Technology Radar</h1>
      <p className="mt-1 text-sm text-muted">USE · EVALUATE · WATCH · IGNORE · RETIRE</p>
      <TechRadar entries={entries} />
    </AppShell>
  );
}
