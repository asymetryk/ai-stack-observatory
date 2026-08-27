import { SUBSCRIPTIONS, detectOverlapClusters, CATALOG, techById } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";
import { SpendDonut } from "@/components/spend-donut";
import { loadLiveStack } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export default async function SubscriptionsPage() {
  const stack = await loadLiveStack();
  const total = SUBSCRIPTIONS.reduce((s, x) => s + x.priceUsd, 0);
  const clusters = detectOverlapClusters(CATALOG, stack);
  const coding = clusters.find((c) => c.technologyIds.includes("cursor"));
  return (
    <AppShell current="/subscriptions">
      <h1 className="text-xl font-semibold">Cost Intelligence</h1>
      <p className="mt-1 text-sm text-muted">
        Advisory only. Overlap does not mean you should cancel.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <section className="rounded-lg border border-line bg-panel p-4">
          <p className="text-xs text-muted">Monthly listed spend</p>
          <p className="text-4xl font-semibold">${total}</p>
          <p className="text-sm text-muted">Annualized ${total * 12} · operator-stated + estimates</p>
          <SpendDonut
            slices={SUBSCRIPTIONS.map((s) => ({
              label: techById(s.technologyId)?.name ?? s.technologyId,
              value: s.priceUsd,
            }))}
          />
          <table className="mt-4 w-full text-sm">
            <tbody>
              {SUBSCRIPTIONS.map((s) => (
                <tr key={s.id} className="border-t border-line">
                  <td className="py-2">{techById(s.technologyId)?.name}</td>
                  <td>${s.priceUsd}/mo</td>
                  <td className="text-muted">{s.renewal ? `renews ${s.renewal}` : "stated amount"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Potential redundant subscriptions</h2>
          <p className="mt-3 text-sm text-muted">
            {coding
              ? `${coding.technologyIds.join(", ")} share ${coding.sharedPct}% capabilities as coding harnesses (IDE/CLI/TUI). That is a different job from agentic runtimes. Estimated avoidable spend is only if you collapsed paid coding seats — advisory, do not auto-cancel.`
              : "No high-overlap paid cluster."}
          </p>
        </section>
      </div>
    </AppShell>
  );
}
