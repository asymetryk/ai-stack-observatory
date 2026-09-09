"use client";

import Link from "next/link";
import { useState } from "react";
import type { CatalogEntry, OperatorStackItem, Recommendation, SavedDecision, StackLane, StackStatus } from "@ai-stack-observatory/core";
import { StatusPill } from "@/components/app-shell";
import { request, useResource, type StackData } from "./observatory-data";
import { button, checkedDate, detailHref, EmptyState, ErrorNotice, humanize, input, panel, primaryButton } from "./observatory-ui";

const statuses: Record<OperatorStackItem["usage"], StackStatus[]> = { current: ["Active", "Testing"], previous: ["Replaced", "Retired", "Cancelled", "Rejected"], considering: ["Evaluating", "Watching", "Rejected"] };
const lanes: StackLane[] = ["access", "models", "coding", "agents", "memory", "collab", "ops", "platform", "toolchain"];
const recommendations: Recommendation[] = ["USE", "EVALUATE", "WATCH", "IGNORE", "REPLACE", "RETIRE"];

export function DecisionEditor({ entry, decision, onSaved }: { entry: CatalogEntry; decision?: SavedDecision | null; onSaved: () => void }) {
  const [recommendation, setRecommendation] = useState<Recommendation | "">(decision?.recommendation ?? "");
  const [rationale, setRationale] = useState(decision?.rationale ?? "");
  const [revisit, setRevisit] = useState(decision?.revisitWhen.join("\n") ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  async function save(event: React.FormEvent) {
    event.preventDefault();
    setPending(true); setError(null); setSaved(false);
    try {
      await request<SavedDecision>("/api/decisions", { method: "POST", body: JSON.stringify({ technologyId: entry.id, recommendation, rationale, revisitWhen: revisit.split("\n").map((line) => line.trim()).filter(Boolean), basedOnRevision: entry.revision }) });
      setSaved(true); onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Decision could not be saved."); }
    finally { setPending(false); }
  }
  return <form onSubmit={save} className="space-y-3" aria-busy={pending}>
    <p className="text-xs leading-5 text-muted">Your decision, not a universal ranking. WATCH / EVALUATE appear on the watchlist. Saving records reviewed catalog revision {entry.revision}.</p>
    {decision && decision.basedOnRevision !== entry.revision ? <p className="text-sm text-watch">Revisit needed: saved on revision {decision.basedOnRevision}, now revision {entry.revision}. Review the changed evidence before saving.</p> : null}
    <label className="block text-sm">Decision<select required className={`${input} mt-1`} value={recommendation} onChange={(event) => { setRecommendation(event.target.value as Recommendation); setSaved(false); }}><option value="" disabled>Choose a decision</option>{recommendations.map((value) => <option key={value}>{value}</option>)}</select></label>
    <label className="block text-sm">Rationale<textarea required maxLength={8000} rows={3} className={`${input} mt-1`} value={rationale} onChange={(event) => { setRationale(event.target.value); setSaved(false); }} /></label>
    <label className="block text-sm">Revisit when <span className="text-xs text-muted">— one condition per line</span><textarea required rows={3} className={`${input} mt-1`} value={revisit} onChange={(event) => { setRevisit(event.target.value); setSaved(false); }} /></label>
    <ErrorNotice error={error} />
    <div className="flex items-center gap-3"><button disabled={pending || !recommendation || !rationale.trim() || !revisit.trim()} className={primaryButton}>{pending ? "Saving decision…" : "Save decision"}</button>{saved ? <p role="status" className="text-sm text-use">Decision saved.</p> : null}</div>
  </form>;
}

export function StackItemEditor({ entry, item, entries, onSaved }: { entry: CatalogEntry; item?: OperatorStackItem; entries: CatalogEntry[]; onSaved: () => void }) {
  const [usage, setUsage] = useState<OperatorStackItem["usage"] | "">(item?.usage ?? "");
  const [status, setStatus] = useState<StackStatus | "">(item?.status ?? "");
  const [lane, setLane] = useState<StackLane | "">(item?.lane ?? "");
  const [notes, setNotes] = useState(item?.notes ?? "");
  const [preference, setPreference] = useState(item?.preference ?? "");
  const [decision, setDecision] = useState(item?.decision ?? "");
  const [cost, setCost] = useState(item?.monthlyCostUsd?.toString() ?? "");
  const [replacedBy, setReplacedBy] = useState(item?.replacedBy ?? "");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function save(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(null);
    try {
      await request<OperatorStackItem>("/api/stack", { method: "PATCH", body: JSON.stringify({ technologyId: entry.id, usage, status, lane, notes, preference, decision, monthlyCostUsd: cost.trim() === "" ? null : Number(cost), replacedBy: status === "Replaced" && replacedBy ? replacedBy : null }) });
      onSaved();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Stack record could not be saved."); }
    finally { setPending(false); }
  }
  return <form className="space-y-4" onSubmit={save} aria-busy={pending}>
    <div className="grid grid-cols-3 gap-3"><label className="text-sm">Usage<select required value={usage} className={`${input} mt-1`} onChange={(event) => { setUsage(event.target.value as OperatorStackItem["usage"]); setStatus(""); setReplacedBy(""); }}><option value="" disabled>Choose usage</option><option value="current">Current</option><option value="previous">Previously used</option><option value="considering">Considering</option></select></label>
    <label className="text-sm">Status<select required value={status} className={`${input} mt-1`} onChange={(event) => setStatus(event.target.value as StackStatus)}><option value="" disabled>Choose status</option>{(usage ? statuses[usage] : []).map((value) => <option key={value}>{value}</option>)}</select></label>
    <label className="text-sm">Stack lane<select required value={lane} className={`${input} mt-1`} onChange={(event) => setLane(event.target.value as StackLane)}><option value="" disabled>Choose lane</option>{lanes.map((value) => <option key={value} value={value}>{humanize(value)}</option>)}</select></label></div>
    <label className="block text-sm">Operator notes<textarea maxLength={8000} className={`${input} mt-1`} rows={3} value={notes} onChange={(event) => setNotes(event.target.value)} /></label>
    <label className="block text-sm">Personal preference<input maxLength={8000} className={`${input} mt-1`} value={preference} onChange={(event) => setPreference(event.target.value)} placeholder="What matters in your workflow?" /></label>
    <label className="block text-sm">Stack decision / context<textarea maxLength={8000} className={`${input} mt-1`} rows={2} value={decision} onChange={(event) => setDecision(event.target.value)} /></label>
    <div className="grid grid-cols-2 gap-3"><label className="text-sm">Monthly cost (USD)<input type="number" min="0" step="0.01" className={`${input} mt-1`} value={cost} onChange={(event) => setCost(event.target.value)} placeholder="Unknown" /><span className="mt-1 block text-xs text-muted">Blank means unknown, not free.</span></label>
    {status === "Replaced" ? <label className="text-sm">Replaced by<select value={replacedBy} className={`${input} mt-1`} onChange={(event) => setReplacedBy(event.target.value)}><option value="">Not recorded</option>{entries.filter((candidate) => candidate.id !== entry.id).map((candidate) => <option value={candidate.id} key={candidate.id}>{candidate.name}</option>)}</select></label> : null}</div>
    <ErrorNotice error={error} /><button disabled={pending || !usage || !status || !lane} className={primaryButton}>{pending ? "Saving stack record…" : item ? "Save stack changes" : "Add to My Stack"}</button>
  </form>;
}

export function MyStack({ initialView = "all", watchlist = false }: { initialView?: string; watchlist?: boolean }) {
  const { data, error, loading, reload } = useResource<StackData>("/api/stack");
  const [view, setView] = useState(initialView);
  const [selectedId, setSelectedId] = useState("");
  const [addingId, setAddingId] = useState("");
  const [notice, setNotice] = useState("");
  const entries = data?.entries ?? [];
  const stack = data?.stack ?? [];
  const decisions = data?.decisions ?? [];
  const watchIds = new Set((data?.watchlist ?? []).map((item) => item.technologyId));
  const visible = entries.filter((entry) => {
    const item = stack.find((value) => value.technologyId === entry.id);
    if (watchlist) return watchIds.has(entry.id);
    if (!item && !decisions.some((decision) => decision.technologyId === entry.id)) return false;
    if (view === "active") return item?.usage === "current";
    if (view === "watch") return watchIds.has(entry.id);
    if (view === "left") return item?.usage === "previous";
    return true;
  });
  const selected = entries.find((entry) => entry.id === selectedId);
  return <div className="space-y-5">
    <ErrorNotice error={error} />{loading ? <p role="status" className="text-sm text-muted">Loading saved stack and decisions…</p> : null}
    {notice ? <p role="status" className="text-sm text-use">{notice}</p> : null}
    <div className="flex flex-wrap items-end justify-between gap-4">
      {!watchlist ? <div className="flex gap-2" aria-label="Stack filter">{[["all", "All records"], ["active", "Current"], ["left", "Previously used"], ["watch", "Watch / evaluate"]].map(([id, label]) => <button key={id} aria-pressed={view === id} className={`${button} ${view === id ? "border-evaluate text-evaluate" : ""}`} onClick={() => setView(id)}>{label}</button>)}</div> : <p className="text-sm text-muted">Saved WATCH / EVALUATE decisions and Watching / Evaluating stack records.</p>}
      <div className="flex items-end gap-2"><label className="text-sm">Add catalog entry<select className={`${input} mt-1 w-64`} value={addingId} onChange={(event) => setAddingId(event.target.value)}><option value="">Choose a tool</option>{entries.filter((entry) => !stack.some((item) => item.technologyId === entry.id)).map((entry) => <option key={entry.id} value={entry.id}>{entry.name}</option>)}</select></label><button className={button} disabled={!addingId} onClick={() => { setSelectedId(addingId); setNotice(""); }}>Edit record</button></div>
    </div>
    <div className={selected ? "grid grid-cols-[minmax(0,1fr)_minmax(24rem,0.8fr)] gap-5" : ""}>
      <div className="space-y-3">{data && !visible.length ? <EmptyState>No saved records in this view. <Link href="/explore" className="text-evaluate underline">Explore tools</Link> or choose a catalog entry above.</EmptyState> : null}{visible.map((entry) => {
        const item = stack.find((value) => value.technologyId === entry.id);
        const decision = decisions.find((value) => value.technologyId === entry.id);
        return <article key={entry.id} className={panel}><div className="flex items-start justify-between gap-3"><div><Link href={detailHref(entry.id)} className="font-semibold hover:text-evaluate">{entry.name}</Link><p className="mt-1 text-xs text-muted">{item ? `${item.usage} · ${item.lane}` : "Decision only — not recorded as installed"} · {entry.primaryCategory ? humanize(entry.primaryCategory) : "Category unknown"}</p></div><div className="flex gap-2">{item ? <StatusPill status={item.status} /> : null}{decision ? <StatusPill status={decision.recommendation} /> : null}</div></div>
          {item?.preference ? <p className="mt-3 text-sm text-use">Personal preference: {item.preference}</p> : null}
          {item?.notes ? <p className="mt-2 whitespace-pre-wrap text-sm text-muted">{item.notes}</p> : null}
          <p className="mt-2 text-sm">{decision?.rationale ?? item?.decision}</p>
          {item?.replacedBy ? <p className="mt-2 text-sm text-muted">Replaced by <Link href={detailHref(item.replacedBy)} className="text-evaluate">{entries.find((candidate) => candidate.id === item.replacedBy)?.name ?? item.replacedBy}</Link></p> : null}
          {decision ? <div className="mt-3 text-xs text-muted"><p>Decision saved {checkedDate(decision.updatedAt)} · based on revision {decision.basedOnRevision}</p>{decision.basedOnRevision !== entry.revision ? <p className="mt-1 text-watch">Revisit needed — catalog is now revision {entry.revision}. Open tool history to review changes.</p> : null}<ul className="mt-2 list-disc pl-4">{decision.revisitWhen.map((condition) => <li key={condition}>{condition}</li>)}</ul></div> : null}
          <div className="mt-4 flex gap-3"><button className={button} onClick={() => { setSelectedId(entry.id); setNotice(""); }}>Edit stack & decision</button><Link className={button} href={detailHref(entry.id)}>Evidence & refresh</Link></div>
        </article>;
      })}</div>
      {selected ? <aside className={`${panel} sticky top-4 max-h-[calc(100vh-4rem)] self-start overflow-auto`}><div className="mb-4 flex items-center justify-between gap-3"><h2 className="font-semibold">{selected.name}</h2><button className={button} onClick={() => setSelectedId("")}>Close editor</button></div><StackItemEditor key={`${selected.id}-${stack.find((item) => item.technologyId === selected.id)?.updatedAt ?? "new"}`} entry={selected} item={stack.find((item) => item.technologyId === selected.id)} entries={entries} onSaved={() => { setNotice("Stack record saved."); reload(); }} /><h3 className="mb-4 mt-6 border-t border-line pt-5 font-semibold">Decision & conditions to revisit</h3><DecisionEditor key={`${selected.id}-${selected.revision}`} entry={selected} decision={decisions.find((decision) => decision.technologyId === selected.id)} onSaved={reload} /></aside> : null}
    </div>
  </div>;
}
