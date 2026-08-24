import { SUBSCRIPTIONS, detectOverlapClusters, CATALOG, STACK, techById } from "@ai-stack-observatory/core";
import { AppShell } from "@/components/app-shell";
import { SpendDonut } from "@/components/spend-donut";

export default function SubscriptionsPage() {
  const total = SUBSCRIPTIONS.reduce((s, x) => s + x.priceUsd, 0);
  const clusters = detectOverlapClusters(CATALOG, STACK);
  const coding = clusters.find((c) => c.technologyIds.includes("cursor"));
  return (
    <AppShell current="/subscriptions">
      <h1 className="text-xl font-semibold">Cost Intelligence</h1>
      <p className="mt-1 text-sm text-muted">
        Advisory only. Overlap does not mean you should cancel.
      </p>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <section className="rounded-lg border border-line bg-panel p-4">
          <p className="text-xs text-muted">Monthly AI stack cost</p>
          <p className="text-4xl font-semibold">${total}</p>
          <p className="text-sm text-muted">Annualized ${total * 12}</p>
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
                  <td className="text-muted">renews {s.renewal}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Potential redundant subscriptions</h2>
          <p className="mt-3 text-sm text-muted">
            {coding
              ? `${coding.technologyIds.join(", ")} share ${coding.sharedPct}% capabilities. Estimated avoidable spend: $240–$720/year if you standardized on one coding harness. This is advisory.`
              : "No high-overlap paid cluster."}
          </p>
        </section>
      </div>
    </AppShell>
  );
}
