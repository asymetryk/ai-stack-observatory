import { techById } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";
import { loadLiveStack } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export default async function WatchlistPage() {
  const stack = await loadLiveStack();
  const items = stack.filter((s) => s.status === "Watching" || s.status === "Evaluating");
  return (
    <AppShell current="/watchlist">
      <h1 className="text-balance text-xl font-semibold">Watch List</h1>
      <p className="mt-1 max-w-3xl text-pretty text-sm text-muted">
        Items with an open question — not a landscape dump. Decision notes say
        what would have to change before they become Active.
      </p>
      {items.length === 0 ? (
        <p className="mt-6 text-sm text-muted">Nothing on the watch list.</p>
      ) : (
        <ul className="mt-6 divide-y divide-line rounded-lg border border-line bg-panel">
          {items.map((item) => {
            const tech = techById(item.technologyId);
            return (
              <li key={item.technologyId} className="px-4 py-3">
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{tech?.name}</p>
                  <StatusPill status={item.status} />
                </div>
                <p className="mt-2 text-pretty text-sm text-muted">{item.decision}</p>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
