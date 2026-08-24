import { CATALOG, STACK, recommend, techById } from "@ai-stack-observatory/core";
import Link from "next/link";
import { AppShell, StatusPill } from "@/components/app-shell";

export default async function AnalyzePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const url = params.url ?? "";
  const id = url.toLowerCase().includes("viking")
    ? "viking"
    : CATALOG.find((t) => t.github && url.includes(t.github.split("/").slice(-1)[0]))?.id ??
      (url ? "viking" : null);

  return (
    <AppShell current="/analyze">
      <h1 className="text-xl font-semibold">Should I care?</h1>
      <form className="mt-4 flex gap-2">
        <input
          name="url"
          defaultValue={url || "https://github.com/example/viking"}
          className="h-11 flex-1 rounded-md border border-line bg-panel px-3"
        />
        <button className="rounded-md bg-watch px-4 text-black">Analyze</button>
      </form>
      {id ? <Result id={id} url={url || "https://github.com/example/viking"} /> : null}
    </AppShell>
  );
}

function Result({ id, url }: { id: string; url: string }) {
  const tech = techById(id)!;
  const card = recommend({ candidate: tech, catalog: CATALOG, stack: STACK });
  return (
    <article className="mt-6 rounded-lg border border-line bg-panel p-6">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-2xl font-semibold">{tech.name}</h2>
          <p className="text-sm text-muted">{url}</p>
        </div>
        <StatusPill status={card.recommendation} />
      </div>
      <dl className="mt-6 grid grid-cols-4 gap-4 text-sm">
        <div>
          <dt className="text-muted">Overlap</dt>
          <dd className="text-2xl">{card.overlapPct}%</dd>
        </div>
        <div>
          <dt className="text-muted">Closest</dt>
          <dd className="text-2xl">{card.closestStackTechnologyId}</dd>
        </div>
        <div>
          <dt className="text-muted">Switching</dt>
          <dd className="text-2xl capitalize">{card.switchingCost}</dd>
        </div>
        <div>
          <dt className="text-muted">Confidence</dt>
          <dd className="text-2xl">{card.confidence}%</dd>
        </div>
      </dl>
      <p className="mt-6 max-w-3xl text-muted">{card.rationale}</p>
      <h3 className="mt-6 text-sm font-semibold">Why {card.recommendation}?</h3>
      <ul className="mt-2 list-disc pl-5 text-sm text-muted">
        {card.why.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      <h3 className="mt-6 text-sm font-semibold">Reevaluate if</h3>
      <ul className="mt-2 list-disc pl-5 text-sm text-muted">
        {card.reevaluateIf.map((w) => (
          <li key={w}>{w}</li>
        ))}
      </ul>
      <div className="mt-6 flex gap-3">
        <Link href="/watchlist" className="rounded-md border border-watch px-4 py-2 text-sm text-watch">
          Add to Watch List
        </Link>
        <Link href="/matrix" className="rounded-md border border-line px-4 py-2 text-sm">
          Compare with {card.closestStackTechnologyId}
        </Link>
      </div>
    </article>
  );
}
