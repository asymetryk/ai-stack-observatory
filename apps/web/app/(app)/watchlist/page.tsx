import { STACK, techById } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";

export default function WatchlistPage() {
  const items = STACK.filter((s) => s.status === "Watching");
  return (
    <AppShell current="/watchlist">
      <h1 className="text-xl font-semibold">Watch List</h1>
      <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-panel">
        {items.map((item) => {
          const tech = techById(item.technologyId);
          return (
            <li key={item.technologyId} className="flex items-center justify-between px-4 py-3">
              <div>
                <p className="font-medium">{tech?.name}</p>
                <p className="text-xs text-muted">{tech?.description}</p>
              </div>
              <StatusPill status="WATCH" />
            </li>
          );
        })}
      </ul>
    </AppShell>
  );
}
