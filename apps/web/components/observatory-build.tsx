"use client";

import Link from "next/link";
import { useState } from "react";
import { Background, Controls, MarkerType, ReactFlow, type Edge, type Node } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import type { CatalogEntry, StackPlan } from "@ai-stack-observatory/core";
import { StatusPill } from "@/components/app-shell";
import { request, useResource, type StackData } from "./observatory-data";
import { button, checkedDate, compareHref, detailHref, EmptyState, ErrorNotice, EvidenceSources, input, panel, primaryButton, Relationships } from "./observatory-ui";

export function BuildStack() {
  const saved = useResource<{ plans: StackPlan[] }>("/api/plan");
  const current = useResource<StackData>("/api/stack");
  const [goal, setGoal] = useState("");
  const [constraintDraft, setConstraintDraft] = useState("");
  const [constraints, setConstraints] = useState<string[]>([]);
  const [plan, setPlan] = useState<StackPlan | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function generate(event: React.FormEvent) {
    event.preventDefault(); setPending(true); setError(null); setPlan(null);
    const submittedConstraints = [...constraints, ...(constraintDraft.trim() ? [constraintDraft.trim()] : [])];
    try {
      const result = await request<StackPlan>("/api/plan", { method: "POST", body: JSON.stringify({ goal, constraints: submittedConstraints }) });
      setConstraints(submittedConstraints); setConstraintDraft(""); setPlan(result); saved.reload(); current.reload();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Stack planning failed. No plan was generated."); }
    finally { setPending(false); }
  }
  const entries = current.data?.entries ?? [];
  const byId = Object.fromEntries(entries.map((entry) => [entry.id, entry]));
  const stack = current.data?.stack ?? [];
  const decisions = current.data?.decisions ?? [];
  const planEntries = plan?.components.map((component) => byId[component.technologyId]).filter((entry): entry is CatalogEntry => !!entry) ?? [];
  return <div className="space-y-5">
    <form onSubmit={generate} className={`${panel} grid grid-cols-[minmax(20rem,1.2fr)_minmax(20rem,1fr)_auto] items-end gap-5`} aria-busy={pending}>
      <label className="text-sm">Goal<input required maxLength={4000} value={goal} onChange={(event) => setGoal(event.target.value)} disabled={pending} className={`${input} mt-2 h-11`} placeholder="What are you trying to build?" /></label>
      <div><label className="text-sm" htmlFor="stack-constraint">Constraints</label><div className="mt-2 flex gap-2"><input id="stack-constraint" maxLength={1000} value={constraintDraft} disabled={pending || constraints.length >= 30} onChange={(event) => setConstraintDraft(event.target.value)} className={input} placeholder="Deployment, budget, scale or existing requirements" /><button type="button" className={button} disabled={pending || !constraintDraft.trim() || constraints.length >= 30} onClick={() => { setConstraints((values) => [...values, constraintDraft.trim()]); setConstraintDraft(""); }}>Add</button></div></div>
      <button className={`${primaryButton} h-11`} disabled={pending || !goal.trim()}>{pending ? "Designing a coherent stack…" : "Recommend a starting stack"}</button>
      {constraints.length ? <div className="col-span-3 flex flex-wrap gap-2">{constraints.map((constraint, index) => <span key={`${index}-${constraint}`} className="flex items-center gap-2 rounded-md border border-line bg-panel-2 px-3 py-1.5 text-sm">{constraint}<button type="button" aria-label={`Remove constraint: ${constraint}`} className="rounded px-1 text-muted hover:text-white focus-visible:outline-2 focus-visible:outline-evaluate" disabled={pending} onClick={() => setConstraints((values) => values.filter((_, position) => position !== index))}>×</button></span>)}</div> : null}
    </form>
    <ErrorNotice error={error} /><ErrorNotice error={current.error} />
    {pending ? <p role="status" className="text-sm text-muted">Using the configured intelligence backend and persisted catalog. No fallback plan will be invented.</p> : null}
    {plan ? <>
      <div className="flex items-start justify-between gap-4"><div><h2 className="text-lg font-semibold">{plan.goal}</h2><p className="mt-1 text-xs text-muted">Saved plan · generated {checkedDate(plan.generatedAt)} · goal and constraints are a planning request, not a record of installed tools.</p><p className="mt-2 text-sm text-muted">{plan.constraints.length ? plan.constraints.join(" · ") : "No additional constraints supplied."}</p></div><span className="shrink-0 rounded border border-watch/40 px-3 py-2 text-xs text-watch">Compatibility needs verification</span></div>
      <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(22rem,1fr)] items-stretch gap-5">
        <section className={panel}><div className="flex items-center gap-3"><h2 className="text-lg font-semibold">Minimum starting stack</h2><span className="text-xs text-muted">Required core + optional later</span></div><PlanArchitecture plan={plan} entries={entries} />
          <div className="overflow-x-auto"><table className="mt-3 w-full text-left text-sm"><thead><tr className="border-b border-line text-xs text-muted"><th className="py-3 pr-3">Status</th><th className="py-3 pr-3">Role / tool</th><th className="py-3 pr-3">Why needed</th><th className="py-3">Alternatives</th></tr></thead><tbody>{plan.components.map((component) => <tr key={component.technologyId} className="border-b border-line last:border-0"><td className="py-4 pr-3 align-top"><span className={`whitespace-nowrap rounded border px-2 py-1 text-xs ${component.required ? "border-evaluate/40 text-evaluate" : "text-muted"}`}>{component.required ? "Required" : "Optional later"}</span></td><td className="py-4 pr-3 align-top"><p className="font-medium">{component.role}</p><Link className="mt-2 inline-block text-evaluate" href={detailHref(component.technologyId)}>{byId[component.technologyId]?.name ?? component.technologyId}</Link></td><td className="max-w-sm py-4 pr-4 align-top leading-6 text-muted">{component.reason}</td><td className="py-4 align-top">{component.alternativeIds.length ? <div className="space-y-2">{component.alternativeIds.map((id) => <Link key={id} href={detailHref(id)} className="block text-evaluate">{byId[id]?.name ?? id}</Link>)}<Link className="block text-xs text-evaluate underline" href={compareHref([component.technologyId, ...component.alternativeIds.slice(0, 5)])}>Compare options</Link></div> : <span className="text-muted">No alternative specified</span>}</td></tr>)}</tbody></table></div>
        </section>
        <aside className={panel}><h2 className="text-lg font-semibold">Against My Stack</h2><p className="mt-2 text-xs leading-5 text-muted">Inventory comparison only. The greenfield plan was generated for the goal, not optimized around your current stack. A match is not proof of compatibility.</p>{current.loading ? <p role="status" className="mt-4 text-sm text-muted">Loading current stack…</p> : null}<ul className="mt-4 divide-y divide-line">{plan.components.map((component) => {
          const item = stack.find((value) => value.technologyId === component.technologyId);
          return <li key={component.technologyId} className="py-4"><div className="flex items-start justify-between gap-2"><Link className="font-medium hover:text-evaluate" href={detailHref(component.technologyId)}>{byId[component.technologyId]?.name ?? component.technologyId}</Link><span className={`rounded border px-2 py-1 text-xs ${item?.usage === "current" ? "border-use/40 text-use" : "text-muted"}`}>{!current.data ? "Inventory unavailable" : item?.usage === "current" ? "Already current" : item ? item.usage === "previous" ? "Previously used" : "Considering" : "Not in My Stack"}</span></div>{item?.preference ? <p className="mt-2 text-sm text-use">Personal preference: {item.preference}</p> : null}{item ? <p className="mt-2 text-sm leading-6 text-muted">{item.notes ?? item.decision}</p> : null}<Link href={detailHref(component.technologyId)} className="mt-2 inline-block text-xs text-evaluate underline">Review personalized fit & evidence</Link></li>;
        })}</ul><p className="mt-4 border-t border-line pt-4 text-xs leading-5 text-muted">Tools outside this plan are not automatically redundant or candidates for retirement.</p><Link href="/stack" className={`${button} mt-4`}>Manage My Stack</Link></aside>
      </div>
      <section className={panel}><h2 className="mb-4 text-lg font-semibold">Actual proposed connections</h2>{plan.connections.length ? <Relationships relationships={plan.connections} entries={entries} /> : <p className="text-sm text-muted">This plan specifies no inter-component connections.</p>}</section>
      <section className={panel}><h2 className="mb-3 text-lg font-semibold">Unresolved choices & what to verify</h2>{plan.unresolvedChoices.length ? <ul className="list-disc space-y-2 pl-5 text-sm leading-6 text-muted">{plan.unresolvedChoices.map((choice) => <li key={choice}>{choice}</li>)}</ul> : <p className="text-sm text-muted">The planner listed no unresolved choices; this is not a measured compatibility result.</p>}</section>
      <section className={panel}><h2 className="text-lg font-semibold">Decisions & evidence</h2><p className="mt-2 text-xs leading-5 text-muted">Current catalog evidence is shown below, not an immutable snapshot of the plan. Recheck sources and regenerate when your goal, constraints or assessments change. Component reasons and connections are planning inferences, not measured findings.</p><div className="mt-4 grid grid-cols-3 gap-5">{planEntries.map((entry) => {
        const decision = decisions.find((value) => value.technologyId === entry.id);
        return <div key={entry.id} className="rounded-md border border-line p-4"><Link className="font-medium text-evaluate" href={detailHref(entry.id)}>{entry.name}</Link><p className="mt-2 text-xs text-muted">Revision {entry.revision} · checked {checkedDate(entry.checkedAt)}</p>{decision ? <div className="mt-3"><StatusPill status={decision.recommendation} /><p className="mt-2 text-sm text-muted">{decision.rationale}</p>{decision.basedOnRevision !== entry.revision ? <p className="mt-2 text-xs text-watch">Saved decision needs review against this revision.</p> : null}</div> : <p className="mt-2 text-xs text-muted">No operator decision saved.</p>}<details className="mt-3"><summary className="cursor-pointer text-sm text-evaluate">Primary sources ({entry.sources.length})</summary><EvidenceSources sources={entry.sources} /></details></div>;
      })}</div></section>
    </> : !pending ? <div className="grid grid-cols-[minmax(0,2.2fr)_minmax(22rem,1fr)] gap-5"><EmptyState><h2 className="mb-2 text-lg font-semibold text-white">Start with the job. Add only what it needs.</h2>Describe your goal and constraints above. A real plan will show the minimum architecture, required and optional roles, connections, alternatives and unresolved decisions.<p className="mt-3"><Link href="/explore" className="text-evaluate underline">Research relevant tools first</Link> to improve the evidence available to the planner.</p></EmptyState><section className={panel}><h2 className="font-semibold">Against My Stack</h2><p className="mt-3 text-sm leading-6 text-muted">After generation, see which proposed tools are recorded as current, previously used or considering. Personal preferences remain separate from general tool assessments.</p></section></div> : null}
    <section className={panel}><h2 className="mb-3 font-semibold">Saved plans</h2><ErrorNotice error={saved.error} />{saved.loading ? <p role="status" className="text-sm text-muted">Loading saved plans…</p> : null}{saved.data?.plans.length ? <ul className="divide-y divide-line">{[...saved.data.plans].reverse().map((item) => <li key={item.id} className="flex items-center justify-between gap-4 py-3"><div><p className="text-sm">{item.goal}</p><p className="mt-1 text-xs text-muted">{checkedDate(item.generatedAt)}</p></div><button className={button} disabled={pending} onClick={() => { setPlan(item); setGoal(item.goal); setConstraints(item.constraints); setConstraintDraft(""); setError(null); }}>Open saved plan</button></li>)}</ul> : saved.data ? <p className="text-sm text-muted">No saved plans. Successful generation saves the complete plan automatically.</p> : null}</section>
  </div>;
}

function PlanArchitecture({ plan, entries }: { plan: StackPlan; entries: CatalogEntry[] }) {
  const ordered = [...plan.components.filter((component) => component.required), ...plan.components.filter((component) => !component.required)];
  const nodes: Node[] = ordered.map((component, index) => ({
    id: component.technologyId,
    position: { x: (index % 3) * 290, y: Math.floor(index / 3) * 160 },
    data: { label: <div className="text-left"><p className="text-xs text-evaluate">{component.required ? "Required" : "Optional later"}</p><p className="mt-1 font-semibold">{component.role}</p><p className="mt-2 text-xs text-muted">{entries.find((entry) => entry.id === component.technologyId)?.name ?? component.technologyId}</p></div> },
    style: { background: "#122338", color: "#e7eef8", border: component.required ? "1px solid #4ea2ff" : "1px dashed #8ea3bd", borderRadius: 8, width: 220, padding: 16 },
  }));
  const edges: Edge[] = plan.connections.map((connection, index) => ({ id: `${plan.id}-${index}`, source: connection.fromId, target: connection.toId, label: connection.kind, markerEnd: { type: MarkerType.ArrowClosed, color: "#8ea3bd" }, style: { stroke: "#8ea3bd" }, labelStyle: { fill: "#8ea3bd", fontSize: 11 }, labelBgStyle: { fill: "#07111f" } }));
  return <div className="mt-4 h-72 overflow-hidden rounded-md border border-line bg-bg" aria-label="Proposed stack architecture; connection details follow below"><ReactFlow colorMode="dark" key={plan.id} nodes={nodes} edges={edges} fitView fitViewOptions={{ padding: 0.2 }} minZoom={0.25} maxZoom={1.2} nodesDraggable={false} nodesConnectable={false} proOptions={{ hideAttribution: true }}><Background color="#1c334d" /><Controls showInteractive={false} /></ReactFlow></div>;
}
