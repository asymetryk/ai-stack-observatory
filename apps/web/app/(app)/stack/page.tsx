import { CATALOG, STACK, SUBSCRIPTIONS, techById } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";

export default function StackPage() {
  return (
    <AppShell current="/stack">
      <h1 className="text-xl font-semibold">My Stack</h1>
      <p className="mt-1 text-sm text-muted">Status tracking for technologies you already have.</p>
      <table className="mt-6 w-full text-left text-sm">
        <thead className="text-xs uppercase text-muted">
          <tr>
            <th className="pb-2">Technology</th>
            <th>Category</th>
            <th>Status</th>
            <th>Cost</th>
          </tr>
        </thead>
        <tbody>
          {STACK.map((item) => {
            const tech = techById(item.technologyId);
            const sub = SUBSCRIPTIONS.find((s) => s.technologyId === item.technologyId);
            return (
              <tr key={item.technologyId} className="border-t border-line">
                <td className="py-3 font-medium">{tech?.name}</td>
                <td className="text-muted">{tech?.categories.join(", ")}</td>
                <td>
                  <StatusPill status={item.status} />
                </td>
                <td>${sub?.priceUsd ?? item.monthlyCostUsd}/mo</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="mt-4 text-xs text-muted">{CATALOG.length} technologies in catalog overlay.</p>
    </AppShell>
  );
}
