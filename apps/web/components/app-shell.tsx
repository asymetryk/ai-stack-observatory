"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { withBasePath } from "@/lib/base-path";

const NAV = [
  { href: "/overview", label: "Overview" },
  { href: "/explore", label: "Explore" },
  { href: "/stack", label: "My Stack" },
  { href: "/radar", label: "Tech Radar" },
  { href: "/analyze", label: "Discover / Analyze" },
  { href: "/matrix", label: "Compare" },
  { href: "/build", label: "Build a stack" },
  { href: "/watchlist", label: "Watchlist" },
  { href: "/subscriptions", label: "Cost Intelligence" },
  { href: "/copilot", label: "AI Copilot" },
  { href: "/map", label: "Stack Map" },
  { href: "/settings", label: "Settings" },
];

const FOOTER = [
  { href: "/analyze", label: "Analyze a repo" },
  { href: "/copilot", label: "Ask the copilot" },
  { href: "/map", label: "Relationship map" },
  { href: "/subscriptions", label: "Listed spend" },
  { href: "/radar", label: "Decision radar" },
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
          <Link href="/" className="text-sm font-semibold">
            AI Stack Observatory
          </Link>
          <p className="mt-3 text-sm">Howard</p>
          <p className="text-xs text-muted">Operator overlay</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 p-3 text-sm">
          {NAV.map((item) => {
            const active = current === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`rounded-md px-3 py-2 ${active ? "bg-panel-2 text-white" : "text-muted hover:bg-panel-2 hover:text-white"}`}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
        <McpStatus />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex-1 overflow-auto p-6">{children}</main>
        <footer className="grid grid-cols-5 gap-3 border-t border-line bg-panel px-6 py-3 text-xs">
          {FOOTER.map((item) => (
            <Link key={item.href} href={item.href} className="text-muted hover:text-white hover:underline">
              {item.label}
            </Link>
          ))}
        </footer>
      </div>
    </div>
  );
}

function McpStatus() {
  const [state, setState] = useState<"loading" | "live" | "down">("loading");
  const [toolCount, setToolCount] = useState(0);

  useEffect(() => {
    let cancelled = false;
    fetch(withBasePath("/mcp"))
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { tools?: string[]; protocol?: string };
        if (!cancelled) {
          setToolCount(body.tools?.length ?? 0);
          setState(body.protocol === "mcp" || (body.tools?.length ?? 0) > 0 ? "live" : "down");
        }
      })
      .catch(() => {
        if (!cancelled) setState("down");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const label =
    state === "loading"
      ? "MCP · checking"
      : state === "live"
        ? `MCP · ${toolCount} tools live`
        : "MCP unreachable";

  return (
    <Link
      href="/settings"
      className={`m-3 rounded-md border px-3 py-2 text-xs ${
        state === "down" ? "border-retire/40 text-retire" : "border-line bg-panel-2 text-muted"
      }`}
    >
      {label}
    </Link>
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
    Replaced: "text-retire border-retire/40",
    Retired: "text-retire border-retire/40",
    Cancelled: "text-ignore border-ignore/40",
  };
  return (
    <span className={`rounded border px-2 py-0.5 text-[11px] font-semibold ${color[status] ?? "text-muted border-line"}`}>
      {status}
    </span>
  );
}
