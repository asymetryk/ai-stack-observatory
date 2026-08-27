"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { CopilotDock } from "@/components/copilot-dock";
import { withBasePath } from "@/lib/base-path";

const NAV_GROUPS = [
  {
    label: "Decide",
    items: [
      { href: "/overview", label: "Overview" },
      { href: "/stack", label: "My Stack" },
      { href: "/radar", label: "Tech Radar" },
    ],
  },
  {
    label: "Inspect",
    items: [
      { href: "/analyze", label: "Discover / Analyze" },
      { href: "/matrix", label: "Compare" },
      { href: "/watchlist", label: "Watchlist" },
      { href: "/subscriptions", label: "Cost Intelligence" },
    ],
  },
  {
    label: "Ask",
    items: [
      { href: "/copilot", label: "AI Copilot" },
      { href: "/map", label: "Stack Map" },
      { href: "/settings", label: "Settings" },
    ],
  },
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
          <div className="mt-4 flex items-center gap-3">
            <div
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-evaluate/20 text-sm font-semibold text-evaluate"
              aria-hidden
            >
              H
            </div>
            <div>
              <p className="text-sm font-semibold">Howard</p>
              <p className="text-xs text-muted">Operator overlay</p>
            </div>
          </div>
        </div>
        <nav className="flex flex-1 flex-col gap-5 p-3 text-sm">
          {NAV_GROUPS.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                {group.label}
              </p>
              <div className="flex flex-col gap-0.5">
                {group.items.map((item) => {
                  const active = current === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`rounded-md border-l-2 px-3 py-2 ${
                        active
                          ? "border-evaluate bg-evaluate/15 text-white"
                          : "border-transparent text-muted hover:bg-panel-2 hover:text-white"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>
        <McpStatus />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <main className="flex min-h-0 flex-1 flex-col overflow-auto p-6">{children}</main>
      </div>
      <Suspense fallback={null}>
        <CopilotDock hidden={current === "/copilot"} />
      </Suspense>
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
      className={`m-3 flex min-h-11 items-center gap-2 rounded-md border px-3 py-2 text-xs ${
        state === "down" ? "border-retire/40 text-retire" : "border-line bg-panel-2 text-muted"
      }`}
    >
      <span
        className={`inline-block h-2 w-2 shrink-0 rounded-full ${
          state === "live" ? "bg-use" : state === "down" ? "bg-retire" : "bg-muted"
        }`}
        aria-hidden
      />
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
