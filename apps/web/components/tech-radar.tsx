"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { detailHref } from "@/components/observatory-ui";
import { AppShell, StatusPill } from "@/components/app-shell";

const RINGS = ["USE", "EVALUATE", "WATCH", "IGNORE", "REPLACE", "RETIRE"] as const;
const COLORS: Record<(typeof RINGS)[number], string> = {
  USE: "#3dd68c",
  EVALUATE: "#4ea2ff",
  WATCH: "#f5a524",
  IGNORE: "#8b9bb0",
  RETIRE: "#f07178",
  REPLACE: "#f07178",
};

const QUADRANTS = [
  { id: "coding", label: "Coding / work", match: (c: string) => c === "coding-harness" },
  { id: "models", label: "Models & access", match: (c: string) => c === "model" || c === "model-access" || c === "voice" },
  { id: "ops", label: "Platform & ops", match: () => true },
  { id: "agents", label: "Agentic runtimes", match: (c: string) => c === "agent-harness" },
] as const;

export type RadarEntry = {
  id: string;
  name: string;
  ring: (typeof RINGS)[number] | string;
  category: string;
  status: string;
  decision: string;
};

function quadrantFor(category: string): (typeof QUADRANTS)[number] {
  return (
    QUADRANTS.find((q, i) => i !== 2 && q.match(category)) ??
    QUADRANTS[2]
  );
}

function polar(entry: RadarEntry, index: number, totalInQuad: number) {
  const ringIndex = Math.max(0, RINGS.indexOf(entry.ring as (typeof RINGS)[number]));
  const quad = quadrantFor(entry.category);
  const quadIndex = QUADRANTS.indexOf(quad);
  const inner = 70;
  const step = 58;
  const radius = inner + ringIndex * step + (index % 3) * 10;
  const start = -Math.PI / 2 + quadIndex * (Math.PI / 2) + 0.12;
  const span = Math.PI / 2 - 0.24;
  const t = totalInQuad <= 1 ? 0.5 : index / (totalInQuad - 1);
  const angle = start + span * t;
  return { x: 450 + radius * Math.cos(angle), y: 450 + radius * Math.sin(angle), quad };
}

function tooltipAnchor(x: number, y: number) {
  const fromRight = x > 620;
  const fromBottom = y > 680;
  return {
    left: `${(x / 900) * 100}%`,
    top: `${(y / 900) * 100}%`,
    transform: `translate(${fromRight ? "calc(-100% - 10px)" : "12px"}, ${fromBottom ? "calc(-100% - 8px)" : "-8px"})`,
  };
}

export function TechRadar({ entries }: { entries: RadarEntry[] }) {
  const [ringFilter, setRingFilter] = useState<string>("all");
  const [selectedId, setSelectedId] = useState<string | null>(entries[0]?.id ?? null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const visible = useMemo(
    () => entries.filter((e) => (ringFilter === "all" ? true : e.ring === ringFilter)),
    [entries, ringFilter],
  );

  const grouped = useMemo(() => {
    const map = new Map<string, RadarEntry[]>();
    for (const e of visible) {
      const q = quadrantFor(e.category).id;
      const list = map.get(q) ?? [];
      list.push(e);
      map.set(q, list);
    }
    return map;
  }, [visible]);

  const placed = useMemo(() => {
    const out: Array<RadarEntry & { x: number; y: number }> = [];
    for (const q of QUADRANTS) {
      const list = grouped.get(q.id) ?? [];
      list.forEach((e, i) => {
        const p = polar(e, i, list.length);
        out.push({ ...e, x: p.x, y: p.y });
      });
    }
    return out;
  }, [grouped]);

  const selected = entries.find((e) => e.id === selectedId);
  const hovered = placed.find((e) => e.id === hoveredId) ?? null;

  return (
    <div className="mt-4 grid grid-cols-[minmax(0,1fr)_22rem] gap-4">
      <div className="rounded-lg border border-line bg-panel p-3">
        <div className="relative">
        <svg
          viewBox="0 0 900 900"
          className="h-[min(78vh,820px)] w-full"
          role="img"
          aria-label="Technology radar"
        >
          {RINGS.map((ring, i) => {
            const r = 70 + i * 58 + 45;
            return (
              <circle
                key={ring}
                cx="450"
                cy="450"
                r={r}
                fill="none"
                stroke={COLORS[ring]}
                strokeOpacity="0.35"
              />
            );
          })}
          <line x1="450" y1="40" x2="450" y2="860" stroke="#1c334d" />
          <line x1="40" y1="450" x2="860" y2="450" stroke="#1c334d" />
          <text x="700" y="80" fill="#8ea3bd" fontSize="16">
            Coding / work
          </text>
          <text x="80" y="80" fill="#8ea3bd" fontSize="16">
            Agentic runtimes
          </text>
          <text x="700" y="840" fill="#8ea3bd" fontSize="16">
            Models & access
          </text>
          <text x="80" y="840" fill="#8ea3bd" fontSize="16">
            Platform & ops
          </text>
          {placed.map((e) => {
            const active = e.id === selectedId;
            const hot = e.id === hoveredId;
            return (
              <g
                key={e.id}
                className="cursor-pointer"
                onMouseEnter={() => setHoveredId(e.id)}
                onMouseLeave={() => setHoveredId((id) => (id === e.id ? null : id))}
                onClick={() => setSelectedId(e.id)}
                role="button"
                tabIndex={0}
                aria-label={`${e.name}: ${e.ring}. Select decision.`}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    setSelectedId(e.id);
                  }
                }}
              >
                <circle cx={e.x} cy={e.y} r="16" fill="transparent" />
                <circle
                  cx={e.x}
                  cy={e.y}
                  r={active || hot ? 9 : 7}
                  fill={COLORS[(e.ring as (typeof RINGS)[number]) || "WATCH"]}
                  stroke={active || hot ? "#e7eef8" : "transparent"}
                  strokeWidth="2"
                />
                {active && !hot ? (
                  <text x={e.x + 12} y={e.y + 4} fill="#e7eef8" fontSize="14">
                    {e.name}
                  </text>
                ) : null}
              </g>
            );
          })}
        </svg>
        {hovered ? (
          <div
            role="tooltip"
            className="pointer-events-none absolute z-20 w-72 max-w-[calc(100%-1.5rem)] rounded-md border border-line bg-panel-2 p-3 shadow-sm"
            style={tooltipAnchor(hovered.x, hovered.y)}
          >
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{hovered.name}</p>
              <StatusPill status={hovered.status} />
            </div>
            <p className="mt-1 text-xs text-muted">
              {hovered.ring} · {hovered.category}
            </p>
            <p className="mt-2 line-clamp-4 text-pretty text-sm text-muted">{hovered.decision}</p>
          </div>
        ) : null}
        </div>
      </div>
      <aside className="flex min-h-0 flex-col gap-3">
        <div className="flex flex-wrap gap-2" aria-label="Radar ring">
          <button
            type="button"
            onClick={() => setRingFilter("all")}
            aria-pressed={ringFilter === "all"}
            className={`rounded-md border px-3 py-1.5 text-sm ${
              ringFilter === "all" ? "border-evaluate bg-panel-2 text-white" : "border-line text-muted"
            }`}
          >
            All
          </button>
          {RINGS.map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => setRingFilter(r)}
              aria-pressed={ringFilter === r}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                ringFilter === r ? "border-evaluate bg-panel-2 text-white" : "border-line text-muted"
              }`}
            >
              {r}
            </button>
          ))}
        </div>
        {selected ? (
          <div className="rounded-lg border border-line bg-panel p-4">
            <div className="flex items-start justify-between gap-2">
              <p className="font-medium">{selected.name}</p>
              <StatusPill status={selected.status} />
            </div>
            <p className="mt-1 text-xs text-muted">
              {selected.ring} · {selected.category}
            </p>
            <p className="mt-3 text-pretty text-sm text-muted">{selected.decision}</p>
            <Link href={detailHref(selected.id)} className="mt-4 inline-block text-sm text-evaluate underline">Open tool evidence & saved decision</Link>
          </div>
        ) : null}
        <ul className="min-h-0 flex-1 space-y-1 overflow-auto rounded-lg border border-line bg-panel p-2 text-sm">
          {visible.map((e) => (
            <li key={e.id}>
              <button
                type="button"
                onClick={() => setSelectedId(e.id)}
                className={`flex w-full items-center justify-between gap-2 rounded-md px-2 py-2 text-left hover:bg-panel-2 ${
                  e.id === selectedId ? "bg-panel-2" : ""
                }`}
              >
                <span className="truncate">{e.name}</span>
                <span className="shrink-0 text-xs text-muted">{e.ring}</span>
              </button>
            </li>
          ))}
        </ul>
      </aside>
    </div>
  );
}

export function RadarPageClient({ entries }: { entries: RadarEntry[] }) {
  return (
    <AppShell current="/radar">
      <h1 className="text-balance text-xl font-semibold">Technology Radar</h1>
      <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
        Persisted operator decisions, not general rankings. Saved recommendations set the ring; otherwise the recorded stack status is used. Hover a blip for a snapshot; select a blip or row for the decision and evidence link.
      </p>
      <TechRadar entries={entries} />
    </AppShell>
  );
}
