import Link from "next/link";
import { getRepository, getWatchlist } from "@ai-stack-observatory/core";
import { AppShell, StatusPill } from "@/components/app-shell";
import { RepositoryIntake } from "@/components/observatory-explore";
import { button, checkedDate, detailHref, EmptyState, humanize, PageHeading, panel } from "@/components/observatory-ui";

export const dynamic = "force-dynamic";

export default function OverviewPage() {
  const repository = getRepository();
  const entries = repository.listEntries();
  const stack = repository.getStack();
  const decisions = repository.getDecisions();
  const current = stack.filter((item) => item.usage === "current");
  const unknownCosts = current.filter((item) => item.monthlyCostUsd === null);
  const subtotal = current.reduce((sum, item) => sum + (item.monthlyCostUsd ?? 0), 0);
  const watchIds = new Set(getWatchlist().map((item) => item.technologyId));
  const changed = decisions.filter((decision) => entries.find((entry) => entry.id === decision.technologyId)?.revision !== decision.basedOnRevision);
  const checked = entries.filter((entry) => entry.checkedAt).sort((left, right) => (right.checkedAt ?? "").localeCompare(left.checkedAt ?? "")).slice(0, 6);
  return <AppShell current="/overview"><PageHeading title="Your Observatory">A persistent catalog and a clear record of what you use, what you are considering, and why.</PageHeading>
    <div className="mb-5 grid grid-cols-5 gap-3">{[["Catalog entries", String(entries.length), "Saved tools, including unverified imports"], ["Current tools", String(current.length), "Explicit operator inventory"], ["Known monthly subtotal", `$${subtotal.toFixed(2)}`, unknownCosts.length ? `${unknownCosts.length} current costs unknown; total incomplete` : "Recorded current costs; not live billing"], ["Watch / evaluate", String(watchIds.size), "Saved open questions"], ["Revisit decisions", String(changed.length), "Catalog revision differs from decision"]].map(([label, value, hint]) => <section key={label} className={panel}><h2 className="text-xs text-muted">{label}</h2><p className="mt-2 text-3xl font-semibold">{value}</p><p className="mt-2 text-xs leading-5 text-muted">{hint}</p></section>)}</div>
    <RepositoryIntake />
    <div className="mt-5 grid grid-cols-3 gap-5"><section className={panel}><h2 className="mb-4 font-semibold">Recently checked tools</h2>{checked.length ? <ul className="divide-y divide-line">{checked.map((entry) => <li key={entry.id} className="py-3"><Link className="font-medium text-evaluate" href={detailHref(entry.id)}>{entry.name}</Link><p className="mt-1 text-xs text-muted">{entry.primaryCategory ? humanize(entry.primaryCategory) : "Category unknown"} · revision {entry.revision}</p><p className="mt-1 text-xs text-muted">{checkedDate(entry.checkedAt)}</p></li>)}</ul> : <EmptyState>No checked primary documentation yet. Analyze a repository to start.</EmptyState>}<Link className={`${button} mt-4`} href="/explore">Explore catalog</Link></section>
    <section className={panel}><h2 className="mb-4 font-semibold">Decisions to revisit</h2>{changed.length ? <ul className="space-y-4">{changed.map((decision) => <li key={decision.technologyId}><div className="flex justify-between gap-2"><Link className="text-evaluate" href={detailHref(decision.technologyId)}>{entries.find((entry) => entry.id === decision.technologyId)?.name ?? decision.technologyId}</Link><StatusPill status={decision.recommendation} /></div><p className="mt-2 text-sm text-muted">{decision.rationale}</p><p className="mt-2 text-xs text-watch">Saved revision {decision.basedOnRevision}; review current evidence.</p></li>)}</ul> : <p className="text-sm leading-6 text-muted">No saved decision currently differs from its catalog revision. This does not verify imported or unchecked evidence.</p>}<Link className={`${button} mt-4`} href="/watchlist">Open watchlist</Link></section>
    <section className={panel}><h2 className="mb-4 font-semibold">My Stack by lane</h2><ul className="space-y-3">{[...new Set(current.map((item) => item.lane))].map((lane) => <li key={lane} className="flex justify-between text-sm"><span className="capitalize text-muted">{humanize(lane)}</span><span>{current.filter((item) => item.lane === lane).length} current</span></li>)}</ul><div className="mt-5 flex flex-wrap gap-2"><Link className={button} href="/stack">Edit inventory</Link><Link className={button} href="/map">Relationship map</Link><Link className={button} href="/build">Build from scratch</Link></div></section></div>
  </AppShell>;
}
