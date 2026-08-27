import { analyzeRepository, notesForAnalysis, techById, type OperatorNote } from "@ai-stack-observatory/core";
import Link from "next/link";
import { AppShell, StatusPill } from "@/components/app-shell";
import { AddNoteForm, OperatorNotes } from "@/components/operator-notes";
import { withBasePath } from "@/lib/base-path";
import { loadLiveOverlay } from "@/lib/notes-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export default async function AnalyzePage({
  searchParams,
}: {
  searchParams: Promise<{ url?: string }>;
}) {
  const params = await searchParams;
  const url = params.url ?? "";
  const overlay = await loadLiveOverlay();
  const result = url
    ? await analyzeRepository(url, { stack: overlay.stack, notes: overlay.notes })
    : null;
  const notes = url ? notesForAnalysis(overlay.notes, url) : [];

  return (
    <AppShell current="/analyze">
      <h1 className="text-balance text-xl font-semibold">Should I care?</h1>
      <form action={withBasePath("/analyze")} className="mt-4 flex gap-2">
        <label className="sr-only" htmlFor="analyze-url">
          GitHub repository URL
        </label>
        <input
          id="analyze-url"
          name="url"
          defaultValue={url || "https://github.com/example/viking"}
          className="h-11 flex-1 rounded-md border border-line bg-panel px-3"
        />
        <button className="h-11 rounded-md bg-evaluate px-4 text-sm font-semibold text-black">Analyze</button>
      </form>
      {result ? <Result result={result} notes={notes} /> : null}
    </AppShell>
  );
}

function sourceLabel(source: string): string {
  if (source === "llm") return "GitHub README + OmniRoute vs your stack";
  if (source === "github") return "GitHub metadata only (no LLM judgment)";
  if (source === "catalog") return "Known catalog item";
  return "Fixture";
}

function Result({
  result,
  notes,
}: {
  result: Awaited<ReturnType<typeof analyzeRepository>>;
  notes: OperatorNote[];
}) {
  const { tech, card, url, error } = result;
  const closest = card.closestStackTechnologyId
    ? techById(card.closestStackTechnologyId)
    : null;
  const related = card.relatedStackTechnologyId
    ? techById(card.relatedStackTechnologyId)
    : null;
  const compareHref =
    card.relationship === "substitute" && closest
      ? `/matrix?ids=${encodeURIComponent(closest.id)}`
      : null;

  return (
    <article className="mt-6 rounded-lg border border-line bg-panel p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-balance text-2xl font-semibold">{tech.name}</h2>
          <p className="text-sm text-muted">{url}</p>
          <p className="mt-1 text-xs text-muted">{sourceLabel(card.analysisSource)}</p>
        </div>
        <StatusPill status={card.recommendation} />
      </div>
      <p className="mt-4 max-w-3xl text-sm leading-6">{card.summary || tech.description}</p>
      {card.jobToBeDone ? (
        <p className="mt-2 text-sm text-muted">Job: {card.jobToBeDone}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-retire" role="status">
          Analysis fallback: {error}
        </p>
      ) : null}
      <dl className="mt-6 grid grid-cols-4 gap-4 text-sm">
        <div>
          <dt className="text-muted">Overlap</dt>
          <dd className="text-2xl tabular-nums">
            {card.relationship === "substitute" ? `${card.overlapPct}%` : "—"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">
            {card.relationship === "related" ? "Related" : "Closest"}
          </dt>
          <dd className="text-2xl">
            {closest?.name ?? related?.name ?? "none"}
          </dd>
        </div>
        <div>
          <dt className="text-muted">Switching</dt>
          <dd className="text-2xl capitalize">{card.switchingCost}</dd>
        </div>
        <div>
          <dt className="text-muted">Confidence</dt>
          <dd className="text-2xl tabular-nums">{card.confidence}%</dd>
        </div>
      </dl>
      <OperatorNotes notes={notes} />
      <AddNoteForm kind="analysis" url={url} />
      <p className="mt-6 max-w-3xl text-pretty text-muted">{card.rationale}</p>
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
        {tech.github ? (
          <a
            href={tech.github}
            className="rounded-md border border-line px-4 py-2 text-sm"
            target="_blank"
            rel="noreferrer"
          >
            View on GitHub
          </a>
        ) : null}
        {compareHref ? (
          <Link href={compareHref} className="rounded-md border border-line px-4 py-2 text-sm">
            Compare with {closest?.name}
          </Link>
        ) : null}
      </div>
    </article>
  );
}
