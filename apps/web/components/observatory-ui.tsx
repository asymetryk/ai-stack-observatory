import Link from "next/link";
import type { CatalogEntry, CatalogRelationship, CatalogSource, EvidenceFact } from "@ai-stack-observatory/core";

export const panel = "rounded-lg border border-line bg-panel p-5";
export const input = "w-full rounded-md border border-line bg-bg px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-evaluate disabled:opacity-50";
export const button = "inline-flex items-center justify-center rounded-md border px-4 py-2 text-sm hover:border-evaluate focus-visible:outline-2 focus-visible:outline-evaluate disabled:cursor-not-allowed disabled:opacity-50";
export const primaryButton = `${button} border-evaluate bg-evaluate font-medium text-black hover:bg-evaluate/90`;
export const detailHref = (id: string) => `/analyze/${encodeURIComponent(id)}`;
export const compareHref = (ids: string[]) => `/matrix?${new URLSearchParams({ ids: ids.join(",") })}`;
export const humanize = (value: string) => value.replace(/[-_]/g, " ");
export function checkedDate(value: string | null | undefined) {
  if (!value) return "Not checked";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "Check date unavailable" : `${date.toISOString().slice(0, 16).replace("T", " ")} UTC`;
}
export function safeExternalUrl(value: string) {
  try { const url = new URL(value); return ["https:", "http:"].includes(url.protocol) ? url.href : undefined; }
  catch { return undefined; }
}
export function ExternalSource({ url, children }: { url: string; children: React.ReactNode }) {
  const href = safeExternalUrl(url);
  return href ? <a href={href} target="_blank" rel="noreferrer" className="break-words text-evaluate underline decoration-evaluate/40 underline-offset-4 hover:decoration-evaluate">{children}</a> : <span>{children} (invalid source URL)</span>;
}
export function ErrorNotice({ error }: { error: string | null }) {
  return error ? <p role="alert" className="rounded-md border border-retire/40 bg-retire/5 p-3 text-sm text-retire">{error}</p> : null;
}
export function EmptyState({ children }: { children: React.ReactNode }) {
  return <div className="rounded-lg border border-dashed border-line p-8 text-center text-sm leading-6 text-muted">{children}</div>;
}
export function PageHeading({ title, children }: { title: string; children: React.ReactNode }) {
  return <header className="mb-5"><h1 className="text-2xl font-semibold tracking-tight">{title}</h1><p className="mt-1 max-w-4xl text-sm leading-6 text-muted">{children}</p></header>;
}
export function Fact({ fact, sources, entries = [] }: { fact: EvidenceFact; sources: CatalogSource[]; entries?: CatalogEntry[] }) {
  return <div className="space-y-1 text-sm leading-6">
    <p className={fact.kind === "unknown" ? "text-muted" : ""}>{fact.value ?? "Unknown — not established by checked sources"}</p>
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span className={`rounded border px-1.5 leading-5 ${fact.kind === "unknown" ? "text-watch" : "text-muted"}`}>{humanize(fact.kind)}</span>
      {fact.sourceIds.map((id) => {
        const separator = id.indexOf("#");
        const source = separator < 0
          ? sources.find((item) => item.id === id)
          : entries.find((entry) => entry.id === id.slice(0, separator))?.sources.find((item) => item.id === id.slice(separator + 1));
        return source ? <span key={id}><ExternalSource url={source.url}>{source.title}</ExternalSource><span className="ml-1 text-muted">· {checkedDate(source.checkedAt)}</span></span> : <span key={id} className="text-watch">Source unavailable: {id}</span>;
      })}
    </div>
    {fact.explanation ? <p className="text-xs text-muted">{fact.explanation}</p> : null}
  </div>;
}
export function EvidenceSources({ sources }: { sources: CatalogSource[] }) {
  return sources.length ? <ul className="divide-y divide-line">{sources.map((source) => <li key={source.id} className="py-3">
    <ExternalSource url={source.url}>{source.title}</ExternalSource>
    <p className="mt-1 text-xs text-muted">{source.status} · checked {checkedDate(source.checkedAt)}</p>
    {source.error ? <p className="mt-1 text-sm text-watch">{source.error}</p> : null}
    {source.excerpt ? <details className="mt-2 text-sm"><summary className="cursor-pointer text-muted">Source excerpt</summary><p className="mt-2 max-h-64 overflow-auto whitespace-pre-wrap break-words text-muted">{source.excerpt}</p></details> : null}
  </li>)}</ul> : <p className="text-sm text-muted">No checked primary sources yet. Imported notes are not verified documentation.</p>;
}
export function EntryTags({ entry }: { entry: CatalogEntry }) {
  return <div className="flex flex-wrap gap-2 text-xs text-muted"><span className="rounded border border-evaluate/40 px-2 py-1 text-evaluate">{entry.primaryCategory ? humanize(entry.primaryCategory) : "Category unknown"}</span>{entry.formFactors.map((form) => <span className="rounded border px-2 py-1" key={form}>{humanize(form)}</span>)}</div>;
}
export function Relationships({ relationships, entries }: { relationships: CatalogRelationship[]; entries: CatalogEntry[] }) {
  return <ul className="space-y-4">{relationships.map((relation, index) => {
    const from = entries.find((entry) => entry.id === relation.fromId);
    const to = entries.find((entry) => entry.id === relation.toId);
    const sources = [...(from?.sources ?? []), ...(to?.sources ?? [])];
    return <li key={`${relation.fromId}-${relation.toId}-${relation.kind}-${index}`} className="rounded-md border border-line p-3"><p className="mb-2 text-sm"><Link className="text-evaluate hover:underline" href={detailHref(relation.fromId)}>{from?.name ?? relation.fromId}</Link><span className="mx-2 text-muted">→ {relation.kind} →</span><Link className="text-evaluate hover:underline" href={detailHref(relation.toId)}>{to?.name ?? relation.toId}</Link></p><Fact fact={relation.rationale} sources={sources} entries={entries} /></li>;
  })}</ul>;
}
