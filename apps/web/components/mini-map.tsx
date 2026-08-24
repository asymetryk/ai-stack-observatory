const LAYERS = ["Models", "Model Access", "Harnesses", "Memory", "Tools & MCP", "External"];

export function MiniMap() {
  return (
    <div className="mt-4 flex items-center justify-between gap-2 text-[11px]">
      {LAYERS.map((layer, i) => (
        <div key={layer} className="flex items-center gap-2">
          <div className="rounded-md border border-line bg-panel-2 px-2 py-3 text-center">
            {layer}
          </div>
          {i < LAYERS.length - 1 ? <span className="text-muted">→</span> : null}
        </div>
      ))}
    </div>
  );
}
