"use client";

import {
  RELATIONSHIPS,
  STACK,
  techById,
} from "@ai-stack-observatory/core";
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  type Edge,
  type Node,
} from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { AppShell } from "@/components/app-shell";

const LAYER_Y: Record<string, number> = {
  model: 0,
  "model-access": 140,
  "coding-harness": 280,
  "agent-harness": 280,
  memory: 420,
  protocol: 560,
  "mcp-server": 560,
  communication: 700,
};

export default function MapPage() {
  const nodes: Node[] = STACK.filter((s) => s.status === "Active" || s.status === "Watching")
    .map((item, index) => {
      const tech = techById(item.technologyId)!;
      const y = LAYER_Y[tech.categories[0]] ?? 560;
      return {
        id: tech.id,
        position: { x: 80 + (index % 8) * 170, y },
        data: { label: `${tech.name}${item.status === "Watching" ? " [WATCH]" : ""}` },
        style: {
          background: item.status === "Watching" ? "#3a2710" : "#122338",
          color: "#e7eef8",
          border: "1px solid #1c334d",
          borderRadius: 8,
          padding: 8,
          fontSize: 12,
        },
      };
    });

  const nodesIds = new Set(nodes.map((n) => n.id));
  const edges: Edge[] = RELATIONSHIPS.filter(
    (r) => nodesIds.has(r.sourceId) && nodesIds.has(r.targetId),
  ).map((r, i) => ({
    id: `${r.sourceId}-${r.type}-${r.targetId}-${i}`,
    source: r.sourceId,
    target: r.targetId,
    label: r.type.replace(/_/g, " "),
    style: { stroke: "#8ea3bd" },
    labelStyle: { fill: "#8ea3bd", fontSize: 10 },
  }));

  return (
    <AppShell current="/map">
      <h1 className="text-xl font-semibold">Detailed Stack Map</h1>
      <p className="mt-1 text-sm text-muted">
        uses · depends on · integrates with · stores memory in · provides model for
      </p>
      <div className="mt-4 h-[70vh] rounded-lg border border-line bg-panel">
        <ReactFlow nodes={nodes} edges={edges} fitView>
          <Background color="#1c334d" />
          <MiniMap />
          <Controls />
        </ReactFlow>
      </div>
    </AppShell>
  );
}
