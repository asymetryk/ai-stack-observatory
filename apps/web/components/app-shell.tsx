import Link from "next/link";

const NAV = [
  { href: "/overview", label: "Overview" },
  { href: "/stack", label: "My Stack" },
  { href: "/radar", label: "Tech Radar" },
  { href: "/analyze", label: "Discover / Analyze" },
  { href: "/matrix", label: "Compare" },
  { href: "/watchlist", label: "Watchlist" },
  { href: "/subscriptions", label: "Subscriptions" },
  { href: "/subscriptions", label: "Cost Intelligence" },
  { href: "/copilot", label: "AI Copilot" },
  { href: "/map", label: "Reports" },
  { href: "/settings", label: "Integrations" },
  { href: "/settings", label: "Settings" },
];

export function AppShell({
  children,
  current,
}: {
  children: React.ReactNode;
  current: string;
}) {
  return (
    <div className="flex min-h-dvh">
      <aside className="flex w-60 shrink-0 flex-col border-r border-line bg-panel">
        <div className="border-b border-line px-5 py-5">
          <Link href="/" className="text-sm font-semibold tracking-wide">
            AI Stack Observatory
          </Link>
          <p className="mt-3 text-sm">Howard</p>
          <p className="text-xs text-use">Pro Plan</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3 text-sm">
          {NAV.map((item) => {
            const active = current === item.href;
            return (
              <Link
                key={item.label}
                href={item.href}
                className={`rounded-md px-3 py-2 ${active ? "bg-panel-2 text-white" : "text-muted hover:bg-panel-2 hover:text-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="m-3 rounded-md border border-line bg-panel-2 px-3 py-2 text-xs text-muted">
          MCP Server Connected
        </div>
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 overflow-auto p-6">{children}</main>
        <footer className="grid grid-cols-5 gap-3 border-t border-line bg-panel px-6 py-3 text-xs text-muted">
          <span>AI-Powered Analysis</span>
          <span>Personalized Recommendations</span>
          <span>Relationship Mapping</span>
          <span>Cost Intelligence</span>
          <span>Continuous Monitoring</span>
        </footer>
      </div>
    </div>
  );
}

export function StatusPill({ status }: { status: string }) {
  const color: Record<string, string> = {
    USE: "text-use border-use/40",
    EVALUATE: "text-evaluate border-evaluate/40",
    WATCH: "text-watch border-watch/40",
    IGNORE: "text-ignore border-ignore/40",
    RETIRE: "text-retire border-retire/40",
    REPLACE: "text-retire border-retire/40",
    Active: "text-use border-use/40",
    Testing: "text-evaluate border-evaluate/40",
    Evaluating: "text-evaluate border-evaluate/40",
    Watching: "text-watch border-watch/40",
    Rejected: "text-ignore border-ignore/40",
  };
  return (
    <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${color[status] ?? "text-muted border-line"}`}>
      {status}
    </span>
  );
}
