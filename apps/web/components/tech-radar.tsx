"use client";

const RINGS = ["USE", "EVALUATE", "WATCH", "IGNORE", "RETIRE"] as const;
const COLORS: Record<(typeof RINGS)[number], string> = {
  USE: "#3dd68c",
  EVALUATE: "#4ea2ff",
  WATCH: "#f5a524",
  IGNORE: "#8b9bb0",
  RETIRE: "#f07178",
};

export function TechRadar({
  entries,
}: {
  entries: { id: string; name: string; ring: string; category: string }[];
}) {
  const cats = Array.from(new Set(entries.map((e) => e.category)));
  return (
    <div className="mt-6 flex gap-8">
      <svg viewBox="0 0 520 520" className="h-[520px] w-[520px]">
        {RINGS.map((ring, i) => {
          const r = 240 - i * 42;
          return (
            <circle
              key={ring}
              cx="260"
              cy="260"
              r={r}
              fill="none"
              stroke={COLORS[ring]}
              strokeOpacity="0.45"
            />
          );
        })}
        {entries.slice(0, 48).map((e, i) => {
          const ringIndex = Math.max(0, RINGS.indexOf(e.ring as (typeof RINGS)[number]));
          const radius = 40 + ringIndex * 42 + (i % 5) * 4;
          const catIndex = Math.max(0, cats.indexOf(e.category));
          const angle = ((catIndex + (i % 7) / 7) / Math.max(cats.length, 1)) * Math.PI * 2;
          const x = 260 + radius * Math.cos(angle);
          const y = 260 + radius * Math.sin(angle);
          return (
            <g key={e.id}>
              <circle cx={x} cy={y} r="5" fill={COLORS[(e.ring as (typeof RINGS)[number]) || "WATCH"]} />
              <text x={x + 7} y={y + 3} fill="#8ea3bd" fontSize="8">
                {e.name}
              </text>
            </g>
          );
        })}
      </svg>
      <ul className="space-y-2 text-sm">
        {RINGS.map((r) => (
          <li key={r} className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full" style={{ background: COLORS[r] }} />
            {r}
          </li>
        ))}
      </ul>
    </div>
  );
}
