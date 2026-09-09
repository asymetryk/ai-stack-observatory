"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Background, Controls, MiniMap as FlowMiniMap, ReactFlow, ReactFlowProvider, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { CatalogEntry, CatalogRelationship, OperatorStackItem } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";
import { button, detailHref, humanize, Relationships } from "@/components/observatory-ui";

const laneY: Record<string, number> = { access: 0, models: 140, coding: 280, agents: 420, memory: 560, collab: 700, ops: 840, platform: 980, toolchain: 1120 };
const laneLabel: Record<string, string> = { access: "Model access", models: "Models", coding: "Coding / work", agents: "Agentic runtimes", memory: "Memory & data", collab: "Collaboration", ops: "Ops", platform: "Platform", toolchain: "Toolchain" };
type FilterId = "live" | "all" | "left";
const filters: { id: FilterId; label: string }[] = [{ id: "live", label: "In use + watching" }, { id: "all", label: "All records" }, { id: "left", label: "Previously used / rejected" }];

export function StackMap({ stack, catalog, relationships }: { stack: OperatorStackItem[]; catalog: CatalogEntry[]; relationships: CatalogRelationship[] }) {
  const [filter, setFilter] = useState<FilterId>("live");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const byId = useMemo(() => Object.fromEntries(catalog.map((entry) => [entry.id, entry])), [catalog]);
  const visible = useMemo(() => stack.filter((item) => byId[item.technologyId] && (filter === "all" || (filter === "live" ? item.usage === "current" || ["Watching", "Evaluating"].includes(item.status) : item.usage === "previous" || item.status === "Rejected"))), [stack, filter, byId]);
  const nodes: Node[] = useMemo(() => {
    const byLane = new Map<string, OperatorStackItem[]>();
    for (const item of visible) { const items = byLane.get(item.lane) ?? []; items.push(item); byLane.set(item.lane, items); }
    return [...byLane].flatMap(([lane, items]) => items.map((item, index) => ({
      id: item.technologyId,
      position: { x: 40 + index * 210, y: laneY[lane] ?? 560 },
      data: { label: <div><p className="text-xs text-muted">{laneLabel[lane] ?? lane}</p><p className="mt-1">{byId[item.technologyId].name}</p><p className="mt-1 text-xs text-muted">{item.usage} · {item.status}</p></div> },
      style: { background: item.usage === "previous" ? "#3a1820" : item.status === "Watching" || item.status === "Evaluating" ? "#3a2710" : "#122338", color: "#e7eef8", border: selectedId === item.technologyId ? "2px solid #4ea2ff" : "1px solid #1c334d", borderRadius: 8, padding: 10, fontSize: 13, width: 180 },
    })));
  }, [visible, byId, selectedId]);
  const edges: Edge[] = useMemo(() => {
    const ids = new Set(nodes.map((node) => node.id));
    return relationships.filter((relation) => ids.has(relation.fromId) && ids.has(relation.toId)).map((relation, index) => ({ id: `${relation.fromId}-${relation.kind}-${relation.toId}-${index}`, source: relation.fromId, target: relation.toId, label: `proposed ${relation.kind}`, style: { stroke: "#8ea3bd" }, labelStyle: { fill: "#8ea3bd", fontSize: 11 }, labelBgStyle: { fill: "#07111f" } }));
  }, [relationships, nodes]);
  const selected = stack.find((item) => item.technologyId === selectedId);
  const selectedTech = selectedId ? byId[selectedId] : undefined;
  const selectedRelationships = selectedId ? relationships.filter((relation) => relation.fromId === selectedId || relation.toId === selectedId) : [];
  return <AppShell current="/map"><div className="flex h-[calc(100dvh-9rem)] min-h-[36rem] flex-col"><div className="flex items-end justify-between gap-4"><div><h1 className="text-xl font-semibold">Detailed Stack Map</h1><p className="mt-1 max-w-4xl text-sm leading-6 text-muted">Persisted inventory by lane. Connections are proposed in saved plans, not verified live integrations. Select a node for operator context and cited reasons.</p></div><div className="flex shrink-0 gap-2" aria-label="Map filter">{filters.map((item) => <button key={item.id} className={`${button} ${filter === item.id ? "border-evaluate text-evaluate" : ""}`} aria-pressed={filter === item.id} onClick={() => { setFilter(item.id); setSelectedId(null); }}>{item.label}</button>)}</div></div>
    <div className="mt-4 grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_23rem] gap-4"><div className="min-h-[28rem] overflow-hidden rounded-lg border border-line bg-panel"><ReactFlowProvider><ReactFlow colorMode="dark" key={filter} nodes={nodes} edges={edges} onNodeClick={(_event, node) => setSelectedId(node.id)} fitView minZoom={0.15} maxZoom={1.5} nodesConnectable={false} proOptions={{ hideAttribution: true }}><Background color="#1c334d" /><FlowMiniMap pannable zoomable /><Controls /></ReactFlow></ReactFlowProvider></div><aside className="overflow-auto rounded-lg border border-line bg-panel p-4"><label className="block text-xs text-muted">Select a stack record<select className="mt-2 w-full rounded border border-line bg-bg p-2 text-sm text-white" value={selectedId ?? ""} onChange={(event) => setSelectedId(event.target.value || null)}><option value="">Choose a tool</option>{visible.map((item) => <option key={item.technologyId} value={item.technologyId}>{byId[item.technologyId].name}</option>)}</select></label>{selected && selectedTech ? <div className="mt-5"><div className="flex items-start justify-between gap-2"><div><h2 className="font-semibold">{selectedTech.name}</h2><p className="mt-1 text-xs text-muted">{laneLabel[selected.lane] ?? selected.lane} · {selectedTech.primaryCategory ? humanize(selectedTech.primaryCategory) : "Category unknown"}</p></div><StatusPill status={selected.status} /></div><p className="mt-3 text-sm leading-6">{selected.decision}</p>{selected.preference ? <p className="mt-3 text-sm text-use">Personal preference: {selected.preference}</p> : null}{selected.notes ? <p className="mt-3 text-sm text-muted">{selected.notes}</p> : null}{selected.replacedBy ? <p className="mt-3 text-sm text-muted">Replaced by <Link className="text-evaluate" href={detailHref(selected.replacedBy)}>{byId[selected.replacedBy]?.name ?? selected.replacedBy}</Link></p> : null}<Link className="mt-4 inline-block text-sm text-evaluate underline" href={detailHref(selected.technologyId)}>Open evidence & advice</Link><h3 className="mb-3 mt-5 text-sm font-semibold">Proposed plan relationships</h3>{selectedRelationships.length ? <Relationships relationships={selectedRelationships} entries={catalog} /> : <p className="text-sm leading-6 text-muted">No saved plan establishes a proposed relationship for this tool. Absence is not evidence of incompatibility.</p>}</div> : <p className="mt-5 text-sm leading-6 text-muted">Select a node or a record above. Shared lanes do not mean tools are interchangeable.</p>}</aside></div>
  </div></AppShell>;
}
