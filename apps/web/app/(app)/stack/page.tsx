import {
  notesForStackItem,
  techById,
  type StackLane,
  type StackStatus,
} from "@ai-stack-observatory/core";
import Link from "next/link";
import { AppShell, StatusPill } from "@/components/app-shell";
import { AddNoteForm, OperatorNotes } from "@/components/operator-notes";
import { loadLiveOverlay } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

const LANES: { id: StackLane; label: string }[] = [
  { id: "access", label: "Model access" },
  { id: "models", label: "Models" },
  { id: "coding", label: "Coding / work harnesses" },
  { id: "agents", label: "Agentic runtimes" },
  { id: "memory", label: "Memory & data" },
  { id: "collab", label: "Collaboration" },
  { id: "ops", label: "Ops & trackers" },
  { id: "platform", label: "Platform" },
  { id: "toolchain", label: "Toolchain" },
];

const FILTERS: { id: string; label: string; statuses?: StackStatus[] }[] = [
  { id: "all", label: "All decisions" },
  { id: "active", label: "In use", statuses: ["Active", "Testing"] },
  { id: "watch", label: "Watching / evaluating", statuses: ["Watching", "Evaluating"] },
  { id: "left", label: "Retired / rejected", statuses: ["Retired", "Replaced", "Rejected"] },
];

export default async function StackPage({
  searchParams,
}: {
  searchParams: Promise<{ view?: string }>;
}) {
  const view = (await searchParams).view ?? "all";
  const filter = FILTERS.find((f) => f.id === view) ?? FILTERS[0];
  const overlay = await loadLiveOverlay();
  const items = overlay.stack.filter((item) =>
    filter.statuses ? filter.statuses.includes(item.status) : true,
  );
  const notes = overlay.notes;

  return (
    <AppShell current="/stack">
      <h1 className="text-balance text-xl font-semibold">My Stack</h1>
      <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
        Operator overlay as of 2026-08-26. Coding harnesses are how you write
        code (IDE, CLI, TUI, multiplexer). Agentic runtimes run named personas.
        Add a note on a row, or ask the copilot from any screen.
      </p>
      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="Stack view">
        {FILTERS.map((f) => {
          const active = f.id === filter.id;
          return (
            <Link
              key={f.id}
              href={f.id === "all" ? "/stack" : `/stack?view=${f.id}`}
              role="tab"
              aria-selected={active}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                active
                  ? "border-evaluate bg-panel-2 text-white"
                  : "border-line text-muted hover:bg-panel-2 hover:text-white"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </div>
      <div className="mt-6 space-y-8">
        {LANES.map((lane) => {
          const laneItems = items.filter((item) => item.lane === lane.id);
          if (laneItems.length === 0) return null;
          return (
            <section key={lane.id}>
              <h2 className="text-sm font-semibold text-muted">{lane.label}</h2>
              {lane.id === "coding" ? (
                <p className="mt-1 text-xs text-muted">
                  Operator coding surfaces. Overlap here is by design, not a merge candidate with persona runtimes.
                </p>
              ) : null}
              {lane.id === "agents" ? (
                <p className="mt-1 text-xs text-muted">
                  Named personas and agent frameworks. Not the daily coding TUI/IDE/CLI set.
                </p>
              ) : null}
              <ul className="mt-2 divide-y divide-line rounded-lg border border-line bg-panel">
                {laneItems.map((item) => {
                  const tech = techById(item.technologyId);
                  return (
                    <li key={item.technologyId} className="px-4 py-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-3">
                        <div>
                          <p className="font-medium">{tech?.name ?? item.technologyId}</p>
                          <p className="text-xs text-muted">
                            {tech?.categories.join(" · ")}
                            {item.replacedBy ? ` · replaced by ${item.replacedBy}` : ""}
                          </p>
                        </div>
                        <StatusPill status={item.status} />
                      </div>
                      <p className="mt-2 text-pretty text-sm text-muted">{item.decision}</p>
                      <OperatorNotes notes={notesForStackItem(notes, item.technologyId)} />
                      <AddNoteForm kind="stack" technologyId={item.technologyId} />
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </AppShell>
  );
}
