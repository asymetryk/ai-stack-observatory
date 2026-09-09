"use client";

import Link from "next/link";
import { useState } from "react";
import type { AlternativeResult, CatalogEntry, CatalogRevision, SavedDecision, StackAdvice } from "@ai-stack-observatory/core";
import { StatusPill } from "@/components/app-shell";
import { request, useResource, type StackData } from "./observatory-data";
import { DecisionEditor } from "./observatory-stack";
import { button, checkedDate, compareHref, detailHref, EmptyState, EntryTags, ErrorNotice, EvidenceSources, ExternalSource, Fact, humanize, panel, primaryButton, Relationships } from "./observatory-ui";

type DetailData = { entry: CatalogEntry; history: CatalogRevision[]; decision: SavedDecision | null; needsReevaluation: boolean };

export function ToolDetail({ id }: { id: string }) {
  const detail = useResource<DetailData>(`/api/catalog/${encodeURIComponent(id)}`);
  const stackData = useResource<StackData>("/api/stack");
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState<string | null>(null);
  const [refreshNotice, setRefreshNotice] = useState("");
  const [researching, setResearching] = useState(false);
  const [alternatives, setAlternatives] = useState<AlternativeResult[] | null>(null);
  const [alternativeError, setAlternativeError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string[]>([id]);
  const [advice, setAdvice] = useState<StackAdvice | null>(null);
  const [advising, setAdvising] = useState(false);
  const [adviceError, setAdviceError] = useState<string | null>(null);
  const entry = detail.data?.entry;
  async function refresh() {
    if (!entry?.github) return;
    setRefreshing(true); setRefreshError(null); setRefreshNotice("");
    try {
      const result = await request<{ entry: CatalogEntry }>("/api/catalog", { method: "POST", body: JSON.stringify({ url: entry.github }) });
      setRefreshNotice(result.entry.revision === entry.revision ? "Sources refreshed; no meaningful assessment changes." : `Assessment changed: revision ${entry.revision} → ${result.entry.revision}. Review history and any saved decision.`);
      setAdvice(null); setAlternatives(null); detail.reload(); stackData.reload();
    } catch (reason) { setRefreshError(reason instanceof Error ? reason.message : "Refresh failed; the saved assessment is unchanged."); }
    finally { setRefreshing(false); }
  }
  async function discover() {
    setResearching(true); setAlternativeError(null);
    try {
      const result = await request<{ alternatives: AlternativeResult[] }>("/api/alternatives", { method: "POST", body: JSON.stringify({ id }) });
      setAlternatives(result.alternatives); stackData.reload();
    } catch (reason) { setAlternativeError(reason instanceof Error ? reason.message : "Alternative research failed."); }
    finally { setResearching(false); }
  }
  async function getAdvice() {
    setAdvising(true); setAdviceError(null); setAdvice(null);
    try {
      const result = await request<{ advice: StackAdvice }>("/api/advice", { method: "POST", body: JSON.stringify({ id }) });
      setAdvice(result.advice);
    } catch (reason) { setAdviceError(reason instanceof Error ? reason.message : "Personalized advice is unavailable."); }
    finally { setAdvising(false); }
  }
  if (!entry) return <div className="space-y-4"><ErrorNotice error={detail.error} />{detail.loading ? <p role="status" className="text-muted">Loading saved tool and evidence…</p> : <EmptyState>This tool could not be loaded. <Link href="/explore" className="text-evaluate underline">Return to Explore</Link><button className={`${button} ml-3`} onClick={detail.reload}>Retry</button></EmptyState>}</div>;
  const allEntries = [...(stackData.data?.entries ?? []).filter((candidate) => candidate.id !== entry.id), entry];
  const stackItem = stackData.data?.stack.find((item) => item.technologyId === id);
  return <div className="space-y-5">
    <div className="flex items-start justify-between gap-4"><div><Link href="/explore" className="text-sm text-evaluate">← Explore catalog</Link><h1 className="mt-3 text-3xl font-semibold">{entry.name}</h1><div className="mt-3"><EntryTags entry={entry} /></div><p className="mt-3 text-xs text-muted">{humanize(entry.assessmentStatus)} · revision {entry.revision} · checked {checkedDate(entry.checkedAt)}</p></div><div className="flex gap-3">{entry.github ? <><ExternalSource url={entry.github}>Repository</ExternalSource><button className={button} disabled={refreshing} onClick={() => void refresh()}>{refreshing ? "Refreshing sources…" : "Refresh assessment"}</button></> : <p className="max-w-xs text-xs text-muted">No verified repository identity is linked. Analyze a repository in Explore; a matching name alone does not establish identity.</p>}</div></div>
    <ErrorNotice error={detail.error ?? refreshError} />{refreshNotice ? <p role="status" className="text-sm text-evaluate">{refreshNotice}</p> : null}{entry.assessmentError ? <ErrorNotice error={entry.assessmentError} /> : null}
    {detail.data?.needsReevaluation ? <p className="rounded border border-watch/40 bg-watch/5 p-3 text-sm text-watch">A saved decision is based on an older revision. Review meaningful changes below before reaffirming it.</p> : null}
    <div className="grid grid-cols-[minmax(0,1.8fr)_minmax(22rem,1fr)] items-start gap-5">
      <div className="space-y-5">
        <section className={panel}><h2 className="mb-4 text-lg font-semibold">General assessment</h2><p className="mb-5 text-xs text-muted">About this tool, independent of your stack and personal preferences. Documented claims are not independent measurements.</p><div className="space-y-5">{[["Purpose / job", entry.purpose], ["Intended audience", entry.audience], ["License", entry.license], ["Deployment", entry.deployment], ["Operational considerations", entry.operations]].map(([label, fact]) => <div key={String(label)}><h3 className="mb-2 text-sm font-semibold">{String(label)}</h3><Fact fact={fact as CatalogEntry["purpose"]} sources={entry.sources} /></div>)}</div>{entry.secondaryCapabilities.length ? <div className="mt-5 border-t border-line pt-4"><h3 className="text-sm font-semibold">Secondary capabilities</h3><p className="mt-2 text-sm text-muted">{entry.secondaryCapabilities.map(humanize).join(" · ")}</p></div> : null}</section>
        <div className="grid grid-cols-2 gap-4">{[{ title: "Strengths", facts: entry.strengths }, { title: "Limitations & trade-offs", facts: entry.limitations }].map((section) => <section key={section.title} className={panel}><h2 className="mb-4 font-semibold">{section.title}</h2>{section.facts.length ? <ul className="space-y-4">{section.facts.map((fact, index) => <li key={index}><Fact fact={fact} sources={entry.sources} /></li>)}</ul> : <p className="text-sm text-muted">Not established by checked sources.</p>}</section>)}</div>
        {Object.keys(entry.facts).length ? <section className={panel}><h2 className="mb-4 font-semibold">Relevant criteria</h2><dl className="space-y-5">{Object.entries(entry.facts).map(([key, fact]) => <div key={key}><dt className="mb-2 text-sm font-semibold capitalize">{humanize(key)}</dt><dd><Fact fact={fact} sources={entry.sources} /></dd></div>)}</dl></section> : null}
        <section className={panel}><div className="flex items-start justify-between gap-3"><div><h2 className="font-semibold">Discover alternatives</h2><p className="mt-2 text-sm text-muted">Research same-job candidates. Relationship reasons explain where a candidate substitutes, complements, depends on, or is merely related.</p></div><button className={`${primaryButton} shrink-0`} disabled={researching} onClick={() => void discover()}>{researching ? "Researching candidates…" : "Find alternatives"}</button></div><div className="mt-4"><ErrorNotice error={alternativeError} /></div>{researching ? <p role="status" className="mt-3 text-sm text-muted">Checking candidate repositories and primary documentation…</p> : null}
          {alternatives?.length === 0 ? <p className="mt-4 text-sm text-muted">No researched alternatives returned. This does not prove that none exist.</p> : null}
          {alternatives?.length ? <div className="mt-4 space-y-3">{alternatives.map((alternative) => <article key={alternative.entry.id} className="rounded-md border border-line p-4"><div className="mb-3 flex items-center justify-between gap-3"><Link className="font-medium text-evaluate" href={detailHref(alternative.entry.id)}>{alternative.entry.name}</Link><label className="flex gap-2 text-sm"><input type="checkbox" checked={selected.includes(alternative.entry.id)} disabled={!selected.includes(alternative.entry.id) && selected.length >= 6} onChange={(event) => setSelected((ids) => event.target.checked ? [...ids, alternative.entry.id] : ids.filter((value) => value !== alternative.entry.id))} />Compare</label></div><EntryTags entry={alternative.entry} /><div className="mt-3"><Relationships relationships={[alternative.relationship]} entries={[...allEntries.filter((candidate) => candidate.id !== alternative.entry.id), alternative.entry]} /></div></article>)}{selected.length >= 2 ? <Link className={primaryButton} href={compareHref(selected)}>Compare {entry.name} with selected alternatives</Link> : <p className="text-xs text-muted">Select at least one alternative to compare with {entry.name} (up to six tools).</p>}</div> : null}
        </section>
      </div>
      <aside className="space-y-5">
        <section className={panel}><h2 className="text-lg font-semibold">Against My Stack</h2><p className="mt-2 text-xs leading-5 text-muted">Personalized advice uses your saved usage, notes and preferences. It does not change the general assessment or save a decision automatically.</p><ErrorNotice error={stackData.error} />{stackItem ? <div className="my-4 rounded border border-line bg-panel-2 p-3"><div className="flex justify-between"><span className="text-sm">{stackItem.usage}</span><StatusPill status={stackItem.status} /></div>{stackItem.preference ? <p className="mt-2 text-sm text-use">{stackItem.preference}</p> : null}<p className="mt-2 text-sm text-muted">{stackItem.notes ?? stackItem.decision}</p></div> : stackData.data ? <p className="my-4 text-sm text-muted">Not recorded in My Stack; installation is not assumed.</p> : null}<button className={`${button} mt-3`} disabled={advising || !stackData.data} onClick={() => void getAdvice()}>{advising ? "Assessing stack fit…" : "Get My Stack advice"}</button><div className="mt-3"><ErrorNotice error={adviceError} /></div>
          {advice ? <div className="mt-4 space-y-4"><StatusPill status={advice.recommendation} /><p className="text-sm leading-6">{advice.rationale}</p><p className="text-xs text-muted">Generated {checkedDate(advice.generatedAt)} · catalog revision {advice.basedOnRevision}</p><Relationships relationships={advice.relationships} entries={allEntries} />{advice.unknowns.length ? <div><h3 className="text-sm font-semibold text-watch">Unresolved evidence</h3><ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-muted">{advice.unknowns.map((value) => <li key={value}>{value}</li>)}</ul></div> : null}<h3 className="text-sm font-semibold">Revisit conditions</h3><ul className="list-disc space-y-1 pl-4 text-sm text-muted">{advice.revisitWhen.map((value) => <li key={value}>{value}</li>)}</ul></div> : null}
          <Link href="/stack" className="mt-4 inline-block text-sm text-evaluate underline">Edit usage, notes & preferences in My Stack</Link>
        </section>
        <section className={panel}><h2 className="mb-4 font-semibold">Save your decision</h2><DecisionEditor key={`${id}-${entry.revision}`} entry={entry} decision={detail.data?.decision} onSaved={() => { detail.reload(); stackData.reload(); setAdvice(null); }} /></section>
      </aside>
    </div>
    <section className={panel} id="evidence"><h2 className="mb-3 text-lg font-semibold">Sources & checked evidence</h2><EvidenceSources sources={entry.sources} /></section>
    <section className={panel} id="history"><h2 className="mb-3 text-lg font-semibold">Meaningful revision history</h2><p className="mb-4 text-sm text-muted">Revisions track assessment changes, not just a repeated fetch. Checked timestamps above show the latest source check.</p>{detail.data?.history.length ? <ul className="divide-y divide-line">{detail.data.history.map((revision) => <li key={revision.revision} className="py-4"><details><summary className="cursor-pointer text-sm">Revision {revision.revision} · {checkedDate(revision.checkedAt)}<span className="ml-3 text-muted">Changed: {revision.changes.map(humanize).join(", ") || "No listed changes"}</span></summary><div className="mt-4 grid grid-cols-2 gap-4"><div><h3 className="mb-2 text-sm font-semibold">Purpose at this revision</h3><Fact fact={revision.entry.purpose} sources={revision.entry.sources} /><p className="mt-2 text-xs text-muted">Category: {revision.entry.primaryCategory ? humanize(revision.entry.primaryCategory) : "Unknown"}</p></div><div><h3 className="mb-2 text-sm font-semibold">License at this revision</h3><Fact fact={revision.entry.license} sources={revision.entry.sources} /></div><div className="col-span-2"><EvidenceSources sources={revision.entry.sources} /></div></div></details></li>)}</ul> : <p className="text-sm text-muted">No researched revisions yet.</p>}</section>
  </div>;
}
