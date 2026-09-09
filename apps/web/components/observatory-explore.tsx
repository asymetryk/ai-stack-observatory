"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { CatalogEntry } from "@ai-stack-observatory/core";
import { request, useResource } from "./observatory-data";
import { button, checkedDate, compareHref, detailHref, EmptyState, EntryTags, ErrorNotice, humanize, input, panel, primaryButton } from "./observatory-ui";

export function RepositoryIntake({ initialUrl = "" }: { initialUrl?: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function analyze(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError(null);
    try {
      const { entry } = await request<{ entry: CatalogEntry }>("/api/catalog", { method: "POST", body: JSON.stringify({ url: url.trim() }) });
      router.push(detailHref(entry.id));
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Repository intake failed.");
      setPending(false);
    }
  }
  return <section className={panel} aria-label="Repository intake">
    <form onSubmit={analyze} className="flex items-end gap-3" aria-busy={pending}>
      <label className="flex-1 text-sm">GitHub repository URL<input type="url" required value={url} onChange={(event) => setUrl(event.target.value)} disabled={pending} placeholder="https://github.com/owner/repository" className={`${input} mt-2 h-11`} /></label>
      <button disabled={pending || !url.trim()} className={`${primaryButton} h-11`}>{pending ? "Reading primary sources…" : "Analyze repository"}</button>
    </form>
    <p className="mt-3 text-xs text-muted" role={pending ? "status" : undefined}>{pending ? "Fetching repository metadata and documentation. Existing entries are refreshed, not duplicated." : "Save a reusable, source-backed tool page. Submitted code is never executed."}</p>
    {error ? <div className="mt-3"><ErrorNotice error={error} /></div> : null}
  </section>;
}

export function ExploreCatalog({ initialQuery = "", initialCategory = "" }: { initialQuery?: string; initialCategory?: string }) {
  const { data, error, loading, reload } = useResource<{ entries: CatalogEntry[] }>("/api/catalog");
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState(initialCategory);
  const [selected, setSelected] = useState<string[]>([]);
  const entries = data?.entries ?? [];
  const categories = [...new Set(entries.flatMap((entry) => entry.primaryCategory ? [entry.primaryCategory] : []))].sort();
  const words = query.toLowerCase().trim().split(/\s+/).filter(Boolean);
  const visible = entries.filter((entry) => {
    const text = [entry.name, entry.id, entry.description, entry.primaryCategory, ...entry.secondaryCapabilities, ...entry.formFactors].join(" ").replace(/[-_]/g, " ").toLowerCase();
    return (!category || entry.primaryCategory === category) && words.every((word) => text.includes(word));
  });
  return <section className="mt-5 space-y-4">
    <div className="flex items-end gap-3">
      <label className="flex-1 text-sm">Search catalog<input type="search" className={`${input} mt-2`} value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a job, tool, capability or form factor" /></label>
      <label className="w-64 text-sm">Primary job / category<select className={`${input} mt-2`} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">All categories</option>{categories.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</select></label>
      <button className={button} onClick={reload} disabled={loading}>Reload catalog</button>
    </div>
    <p className="text-xs leading-5 text-muted">Primary job is not an exclusive taxonomy. Secondary capabilities and form factors remain visible; a terminal emulator, multiplexer and agent workspace are not automatically substitutes. Paste a repository to research a tool beyond the catalog.</p>
    <ErrorNotice error={error} />
    {loading ? <p role="status" className="text-sm text-muted">Loading persistent catalog…</p> : null}
    <div className="flex min-h-10 items-center justify-between gap-3"><p className="text-sm text-muted">{data ? `${visible.length} matching catalog entries` : ""}</p><div className="flex items-center gap-3">{selected.length ? <button className="text-sm text-muted underline" onClick={() => setSelected([])}>Clear selection</button> : null}{selected.length >= 2 ? <Link href={compareHref(selected)} className={primaryButton}>Compare selected ({selected.length})</Link> : <span className="text-xs text-muted">Select 2–6 tools to compare</span>}</div></div>
    {data && !visible.length ? <EmptyState>No matching tools. Try another job or analyze a GitHub repository above.</EmptyState> : null}
    <div className="grid grid-cols-3 gap-4">{visible.map((entry) => <article key={entry.id} className={`${panel} flex flex-col gap-3`}>
      <div className="flex items-start justify-between gap-2"><Link className="text-lg font-semibold hover:text-evaluate" href={detailHref(entry.id)}>{entry.name}</Link><label className="flex items-center gap-2 text-xs text-muted"><input type="checkbox" checked={selected.includes(entry.id)} disabled={!selected.includes(entry.id) && selected.length >= 6} onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, entry.id] : ids.filter((id) => id !== entry.id))} aria-label={`Compare ${entry.name}`} />Compare</label></div>
      <EntryTags entry={entry} />
      <p className="text-sm leading-6 text-muted">{entry.purpose.value ?? entry.description}</p>
      {entry.secondaryCapabilities.length ? <p className="text-xs text-muted">Also: {entry.secondaryCapabilities.map(humanize).join(" · ")}</p> : null}
      <p className="mt-auto border-t border-line pt-3 text-xs text-muted">{humanize(entry.assessmentStatus)} · {checkedDate(entry.checkedAt)}</p>
      {entry.assessmentError ? <p className="text-xs text-watch">{entry.assessmentError}</p> : null}
    </article>)}</div>
  </section>;
}
