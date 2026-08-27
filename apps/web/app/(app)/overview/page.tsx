import {
  ANALYSES,
  CATALOG,
  SUBSCRIPTIONS,
  kpis,
  recommend,
  techById,
  type StackItem,
} from "@ai-stack-observatory/core";
import Link from "next/link";
import { AppShell, StatusPill } from "@/components/app-shell";
import { SpendDonut } from "@/components/spend-donut";
import { MiniMap } from "@/components/mini-map";
import { withBasePath } from "@/lib/base-path";
import { loadLiveStack } from "@/lib/notes-store";

export const dynamic = "force-dynamic";

export default async function OverviewPage() {
  const stack = await loadLiveStack();
  const k = kpis(stack);
  const recent = ANALYSES;
  const spend = SUBSCRIPTIONS.map((s) => ({
    label: techById(s.technologyId)?.name ?? s.technologyId,
    value: s.priceUsd,
  }));

  return (
    <AppShell current="/overview">
      <div className="grid grid-cols-5 gap-3">
        {[
          ["Active Technologies", String(k.activeTechnologies), "operator overlay"],
          ["Monthly Spend", `$${k.monthlySpendUsd}`, "estimates + operator-stated"],
          ["Experimental Tools", String(k.experimental), "testing + evaluating"],
          ["Potential Duplicates", String(k.potentialDuplicates), "active overlap clusters"],
          ["Watch List", String(k.watchList), "open questions"],
        ].map(([label, value, hint]) => (
          <div key={label} className="rounded-lg border border-line bg-panel p-4">
            <p className="text-xs text-muted">{label}</p>
            <p className="mt-2 text-3xl font-semibold">{value}</p>
            <p className="mt-1 text-xs text-muted">{hint}</p>
          </div>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-3 gap-4">
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Stack Map</h2>
          <MiniMap />
        </section>
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Spend Breakdown</h2>
          <p className="text-xs text-muted">${k.monthlySpendUsd} total · {SUBSCRIPTIONS.length} subscriptions</p>
          <SpendDonut slices={spend} />
        </section>
        <section className="rounded-lg border border-line bg-panel p-4">
          <h2 className="text-sm font-semibold">Analyze Technology</h2>
          <form action={withBasePath("/analyze")} className="mt-3 flex gap-2">
            <input
              name="url"
              defaultValue="https://github.com/example/viking"
              className="h-10 flex-1 rounded-md border border-line bg-bg px-3 text-sm"
            />
            <button className="rounded-md bg-evaluate px-3 text-sm text-black">Analyze</button>
          </form>
          <ul className="mt-4 space-y-2 text-sm">
            {recent.map((a) => (
              <li key={a.id} className="flex items-center justify-between">
                <Link href={`/analyze/${a.technologyId}`} className="hover:underline">
                  {techById(a.technologyId)?.name}
                </Link>
                <StatusPill status={a.recommendation} />
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-4 rounded-lg border border-line bg-panel p-4">
        <h2 className="text-sm font-semibold">Deep analysis</h2>
        <VikingPeek stack={stack} />
      </section>
    </AppShell>
  );
}

function VikingPeek({ stack }: { stack: StackItem[] }) {
  const viking = techById("viking")!;
  const card = recommend({ candidate: viking, catalog: CATALOG, stack });
  return (
    <div className="mt-3 grid grid-cols-2 gap-6 text-sm">
      <div>
        <p className="text-lg font-semibold">Viking</p>
        <p className="text-muted">Persistent Agent Memory System · MIT · 2.1k stars · Updated 2 days ago</p>
        <div className="mt-3 flex gap-3">
          <StatusPill status={card.recommendation} />
          <span>{card.overlapPct}% overlap</span>
          <span>{card.confidence}% confidence</span>
        </div>
        <ul className="mt-3 list-disc pl-5 text-muted">
          {card.why.slice(0, 4).map((w) => (
            <li key={w}>{w}</li>
          ))}
        </ul>
      </div>
      <p className="text-muted">{card.rationale} Closest match: Graft.</p>
    </div>
  );
}
