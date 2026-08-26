"use client";

import { useMemo, useState } from "react";
import {
  Background,
  Controls,
  MiniMap as FlowMiniMap,
  ReactFlow,
  ReactFlowProvider,
  type Edge,
  type Node,
  type NodeMouseHandler,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { Relationship, StackItem, Technology } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";

const LANE_Y: Record<string, number> = {
  access: 0,
  models: 140,
  coding: 280,
  agents: 420,
  memory: 560,
  collab: 700,
  ops: 840,
  platform: 980,
  toolchain: 1120,
};

const LANE_LABEL: Record<string, string> = {
  access: "Model access",
  models: "Models",
  coding: "Coding / work",
  agents: "Agentic runtimes",
  memory: "Memory & data",
  collab: "Collaboration",
  ops: "Ops",
  platform: "Platform",
  toolchain: "Toolchain",
};

type FilterId = "live" | "all" | "left";

const FILTERS: { id: FilterId; label: string }[] = [
  { id: "live", label: "In use + watching" },
  { id: "all", label: "All decisions" },
  { id: "left", label: "Retired / rejected" },
];

function matchesFilter(item: StackItem, filter: FilterId) {
  if (filter === "all") return true;
  if (filter === "live") {
    return item.status === "Active" || item.status === "Testing" || item.status === "Watching" || item.status === "Evaluating";
  }
  return item.status === "Retired" || item.status === "Replaced" || item.status === "Rejected";
}

function nodeColor(status: string) {
  if (status === "Watching" || status === "Evaluating") return "#3a2710";
  if (status === "Retired" || status === "Replaced") return "#3a1820";
  if (status === "Rejected") return "#1a2430";
  return "#122338";
}

export function StackMap({
  stack,
  catalog,
  relationships,
}: {
  stack: StackItem[];
  catalog: Technology[];
  relationships: Relationship[];
}) {
  const [filter, setFilter] = useState<FilterId>("live");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const byId = useMemo(
    () => Object.fromEntries(catalog.map((t) => [t.id, t])),
    [catalog],
  );

  const visible = useMemo(
    () => stack.filter((item) => matchesFilter(item, filter) && byId[item.technologyId]),
    [stack, filter, byId],
  );

  const nodes: Node[] = useMemo(() => {
    const byLane = new Map<string, StackItem[]>();
    for (const item of visible) {
      const list = byLane.get(item.lane) ?? [];
      list.push(item);
      byLane.set(item.lane, list);
    }
    const built: Node[] = [];
    for (const [lane, items] of byLane) {
      items.forEach((item, index) => {
        const tech = byId[item.technologyId];
        built.push({
          id: tech.id,
          position: { x: 40 + index * 200, y: LANE_Y[lane] ?? 560 },
          data: { label: `${tech.name}${item.status === "Watching" ? " · watch" : ""}` },
          style: {
            background: nodeColor(item.status),
            color: "#e7eef8",
            border: selectedId === tech.id ? "2px solid #4ea2ff" : "1px solid #1c334d",
            borderRadius: 8,
            padding: 10,
            fontSize: 13,
            width: 170,
          },
        });
      });
    }
    return built;
  }, [visible, byId, selectedId]);

  const nodeIds = useMemo(() => new Set(nodes.map((n) => n.id)), [nodes]);
  const edges: Edge[] = useMemo(
    () =>
      relationships
        .filter((r) => nodeIds.has(r.sourceId) && nodeIds.has(r.targetId))
        .map((r, i) => ({
          id: `${r.sourceId}-${r.type}-${r.targetId}-${i}`,
          source: r.sourceId,
          target: r.targetId,
          label: r.type.replace(/_/g, " "),
          style: { stroke: "#8ea3bd" },
          labelStyle: { fill: "#8ea3bd", fontSize: 11 },
        })),
    [relationships, nodeIds],
  );

  const selected = selectedId ? stack.find((s) => s.technologyId === selectedId) : undefined;
  const selectedTech = selectedId ? byId[selectedId] : undefined;
  const selectedRels = selectedId
    ? relationships.filter((r) => r.sourceId === selectedId || r.targetId === selectedId)
    : [];

  const onNodeClick: NodeMouseHandler = (_event, node) => {
    setSelectedId(node.id);
  };

  return (
    <AppShell current="/map">
      <div className="flex h-[calc(100dvh-9rem)] min-h-[36rem] flex-col">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-balance text-xl font-semibold">Detailed Stack Map</h1>
            <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
              One row per decision lane. Click a node for the decision note and relationships.
            </p>
          </div>
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Map filter">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                role="tab"
                aria-selected={filter === f.id}
                onClick={() => {
                  setFilter(f.id);
                  setSelectedId(null);
                }}
                className={`rounded-md border px-3 py-1.5 text-sm ${
                  filter === f.id
                    ? "border-evaluate bg-panel-2 text-white"
                    : "border-line text-muted hover:bg-panel-2 hover:text-white"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-4 grid min-h-0 flex-1 grid-cols-[1fr_20rem] gap-4">
          <div className="min-h-[28rem] overflow-hidden rounded-lg border border-line bg-panel">
            <ReactFlowProvider>
              <ReactFlow
                key={filter}
                nodes={nodes}
                edges={edges}
                onNodeClick={onNodeClick}
                fitView
                minZoom={0.25}
                maxZoom={1.5}
                proOptions={{ hideAttribution: true }}
              >
                <Background color="#1c334d" />
                <FlowMiniMap pannable zoomable />
                <Controls />
              </ReactFlow>
            </ReactFlowProvider>
          </div>
          <aside className="overflow-auto rounded-lg border border-line bg-panel p-4">
            {selected && selectedTech ? (
              <>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-medium">{selectedTech.name}</p>
                    <p className="text-xs text-muted">
                      {LANE_LABEL[selected.lane] ?? selected.lane} · {selectedTech.categories.join(" · ")}
                    </p>
                  </div>
                  <StatusPill status={selected.status} />
                </div>
                <p className="mt-3 text-pretty text-sm text-muted">{selected.decision}</p>
                {selectedRels.length ? (
                  <ul className="mt-4 space-y-1 text-sm">
                    {selectedRels.map((r) => (
                      <li key={`${r.sourceId}-${r.type}-${r.targetId}`}>
                        <button
                          type="button"
                          className="text-left text-evaluate hover:underline"
                          onClick={() =>
                            setSelectedId(r.sourceId === selectedId ? r.targetId : r.sourceId)
                          }
                        >
                          {r.sourceId} {r.type.replace(/_/g, " ")} {r.targetId}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-4 text-sm text-muted">No mapped relationships for this node.</p>
                )}
              </>
            ) : (
              <p className="text-pretty text-sm text-muted">
                Click a node. Rows are lanes: coding harnesses are not the same as agentic runtimes.
              </p>
            )}
          </aside>
        </div>
      </div>
    </AppShell>
  );
}
