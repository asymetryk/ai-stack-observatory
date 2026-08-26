import Link from "next/link";

const LAYERS = [
  "Models",
  "Access",
  "Coding",
  "Agents",
  "Memory",
  "Collab",
];

export function MiniMap() {
  return (
    <div>
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[11px]">
        {LAYERS.map((layer, i) => (
          <div key={layer} className="flex items-center gap-2">
            <div className="rounded-md border border-line bg-panel-2 px-2 py-3 text-center">{layer}</div>
            {i < LAYERS.length - 1 ? <span className="text-muted">→</span> : null}
          </div>
        ))}
      </div>
      <Link href="/map" className="mt-3 inline-block text-sm text-evaluate hover:underline">
        Open the interactive map
      </Link>
    </div>
  );
}
