import { parseGithubRepo } from "./ingest/github.js";
import { CATALOG, STACK } from "./demo-store.js";
import type { StackItem, StackStatus } from "./types.js";
import { STACK_STATUSES } from "./types.js";

export type OperatorNoteKind = "stack" | "analysis";
export type OperatorNoteSource = "copilot" | "operator" | "seed";

export interface OperatorNote {
  id: string;
  createdAt: string;
  updatedAt?: string;
  kind: OperatorNoteKind;
  technologyId?: string;
  url?: string;
  text: string;
  source: OperatorNoteSource;
  deleted?: boolean;
}

export interface OperatorNoteDraft {
  kind: OperatorNoteKind;
  technologyId?: string;
  url?: string;
  text: string;
}

export interface StackPatch {
  technologyId: string;
  status?: StackStatus;
  decision?: string;
  hidden?: boolean;
}

export interface OperatorState {
  notes: OperatorNote[];
  stackPatches: StackPatch[];
}

export interface CopilotPageContext {
  path?: string;
  url?: string;
  technologyId?: string;
}

export type CopilotAction =
  | { op: "note.add"; kind: OperatorNoteKind; technologyId?: string; url?: string; text: string }
  | { op: "note.edit"; id: string; text: string }
  | { op: "note.delete"; id: string }
  | { op: "stack.patch"; technologyId: string; status?: StackStatus; decision?: string; hidden?: boolean };

const NOTE_INTENT =
  /\b(remember|note that|add a note|don'?t need|do not need|wouldn'?t need|i prefer|prefer using|prefer cmux|save this|for the record)\b/i;
const DELETE_INTENT = /\b(delete|remove|forget|drop)\b.+\bnote\b|\bforget (that|this|the note)\b/i;
const EDIT_INTENT = /\b(edit|update|change|replace)\b.+\bnote\b/i;

const COMET_OWNERS = /zeron|xeron/;
const COMET_REPOS = /^comet(-native)?$/i;

export const SEED_OPERATOR_NOTES: OperatorNote[] = [
  {
    id: "seed-comet-cmux",
    createdAt: "2026-08-26T00:00:00.000Z",
    kind: "analysis",
    url: "https://github.com/zeronsh/comet",
    text: "Do not need Comet/Zeron for coding-agent session control. Prefer cmux with Ohmypi (omp) as the live pairing.",
    source: "seed",
  },
  {
    id: "seed-ohmypi-cmux",
    createdAt: "2026-08-26T00:00:00.000Z",
    kind: "stack",
    technologyId: "ohmypi",
    text: "Live coding TUI is Ohmypi inside cmux. Comet/Zeron is not a needed extra control plane.",
    source: "seed",
  },
  {
    id: "seed-cmux-ohmypi",
    createdAt: "2026-08-26T00:00:00.000Z",
    kind: "stack",
    technologyId: "cmux",
    text: "Preferred multiplexer for Ohmypi (omp) sessions. Replaces the need to adopt Comet/Zeron.",
    source: "seed",
  },
];

export function analysisUrlKey(url: string): string {
  const parsed = parseGithubRepo(url);
  if (parsed) {
    return `github:${parsed.owner.toLowerCase()}/${parsed.repo.toLowerCase()}`;
  }
  return url.trim().toLowerCase().replace(/\/+$/, "");
}

export function isCometAnalysisUrl(url: string): boolean {
  const parsed = parseGithubRepo(url);
  if (parsed) {
    return COMET_OWNERS.test(parsed.owner.toLowerCase()) && COMET_REPOS.test(parsed.repo);
  }
  const blob = url.toLowerCase();
  return blob.includes("comet") && (blob.includes("zeron") || blob.includes("xeron"));
}

export function notesMatchAnalysis(note: OperatorNote, url: string): boolean {
  if (note.kind !== "analysis" || !note.url || note.deleted) return false;
  if (analysisUrlKey(note.url) === analysisUrlKey(url)) return true;
  return isCometAnalysisUrl(note.url) && isCometAnalysisUrl(url);
}

export function notesForStackItem(notes: OperatorNote[], technologyId: string): OperatorNote[] {
  return notes
    .filter((note) => !note.deleted && note.kind === "stack" && note.technologyId === technologyId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function notesForAnalysis(notes: OperatorNote[], url: string): OperatorNote[] {
  return notes
    .filter((note) => notesMatchAnalysis(note, url))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export function mergeOperatorNotes(stored: OperatorNote[], seeds = SEED_OPERATOR_NOTES): OperatorNote[] {
  const byId = new Map<string, OperatorNote>();
  for (const note of seeds) byId.set(note.id, note);
  for (const note of stored) {
    if (note.deleted) byId.delete(note.id);
    else byId.set(note.id, note);
  }
  return [...byId.values()].filter((note) => !note.deleted).sort((a, b) => a.createdAt.localeCompare(b.createdAt));
}

export function applyStackPatches(stack: StackItem[], patches: StackPatch[]): StackItem[] {
  const latest = new Map<string, StackPatch>();
  for (const patch of patches) latest.set(patch.technologyId, { ...latest.get(patch.technologyId), ...patch });
  return stack
    .filter((item) => !latest.get(item.technologyId)?.hidden)
    .map((item) => {
      const patch = latest.get(item.technologyId);
      if (!patch) return item;
      return {
        ...item,
        status: patch.status ?? item.status,
        decision: patch.decision ?? item.decision,
      };
    });
}

export function createOperatorNote(
  draft: OperatorNoteDraft,
  source: OperatorNoteSource,
  now = new Date(),
): OperatorNote {
  const text = draft.text.trim();
  if (!text) throw new Error("note text required");
  if (draft.kind === "stack" && !draft.technologyId) {
    throw new Error("stack notes need a technologyId");
  }
  if (draft.kind === "analysis" && !draft.url) {
    throw new Error("analysis notes need a url");
  }
  return {
    id: `note-${now.getTime().toString(36)}-${Math.random().toString(36).slice(2, 8)}`,
    createdAt: now.toISOString(),
    kind: draft.kind,
    technologyId: draft.kind === "stack" ? draft.technologyId : undefined,
    url: draft.kind === "analysis" ? draft.url : undefined,
    text,
    source,
  };
}

export function notesBrief(notes: OperatorNote[]): string {
  const live = notes.filter((note) => !note.deleted);
  if (!live.length) return "(none yet)";
  return live
    .map((note) => {
      const target = note.kind === "stack" ? note.technologyId : note.url;
      return `[${note.id} ${note.kind} ${target}] ${note.text}`;
    })
    .join("\n");
}

export function parseCopilotNoteTrailer(answer: string): {
  answer: string;
  drafts: OperatorNoteDraft[];
} {
  const parsed = parseCopilotActions(answer);
  return {
    answer: parsed.answer,
    drafts: parsed.actions.flatMap((action) =>
      action.op === "note.add"
        ? [{ kind: action.kind, technologyId: action.technologyId, url: action.url, text: action.text }]
        : [],
    ),
  };
}

export function parseCopilotActions(answer: string): { answer: string; actions: CopilotAction[] } {
  let cleaned = answer;
  const actions: CopilotAction[] = [];

  const multi = answer.match(/ASO_ACTIONS:\s*(\[[\s\S]*?\])/i);
  if (multi) {
    cleaned = cleaned.replace(multi[0], "").trim();
    const parsed = parseJson(multi[1]);
    if (Array.isArray(parsed)) {
      for (const item of parsed) {
        const action = asAction(item);
        if (action) actions.push(action);
      }
    }
  }

  const single = cleaned.match(/ASO_NOTE:\s*(\{[\s\S]*?\}|null)/i);
  if (single) {
    cleaned = cleaned.replace(single[0], "").trim();
    if (single[1].trim() !== "null") {
      const draft = asDraft(parseJson(single[1]));
      if (draft) {
        actions.push({
          op: "note.add",
          kind: draft.kind,
          technologyId: draft.technologyId,
          url: draft.url,
          text: draft.text,
        });
      }
    }
  }

  return { answer: cleaned.replace(/\n{3,}/g, "\n\n").trim(), actions };
}

export function inferNotesFromQuestion(
  question: string,
  context: CopilotPageContext = {},
  notes: OperatorNote[] = [],
): OperatorNoteDraft[] {
  return inferActionsFromQuestion(question, context, notes).flatMap((action) =>
    action.op === "note.add"
      ? [{ kind: action.kind, technologyId: action.technologyId, url: action.url, text: action.text }]
      : [],
  );
}

export function inferActionsFromQuestion(
  question: string,
  context: CopilotPageContext = {},
  notes: OperatorNote[] = [],
): CopilotAction[] {
  const q = question.trim();
  if (!q) return [];

  if (DELETE_INTENT.test(q)) {
    const targets = matchingNotes(q, context, notes);
    return targets.map((note) => ({ op: "note.delete" as const, id: note.id }));
  }

  if (EDIT_INTENT.test(q)) {
    const text = q.replace(/^[\s\S]*?\bto\b[:\s]*/i, "").trim() || q;
    const targets = matchingNotes(q, context, notes);
    return targets.map((note) => ({ op: "note.edit" as const, id: note.id, text }));
  }

  const patch = inferStackPatch(q);
  const actions: CopilotAction[] = patch ? [patch] : [];

  if (!NOTE_INTENT.test(q)) return actions;

  const url = firstGithubUrl(q) ?? context.url?.trim();
  const stackIds = mentionedStackIds(q);
  if (context.technologyId && !stackIds.includes(context.technologyId)) {
    const onStack = (context.path ?? "").includes("/stack");
    if (onStack) stackIds.push(context.technologyId);
  }

  if (url && (isCometAnalysisUrl(url) || (context.path ?? "").includes("/analyze") || firstGithubUrl(q))) {
    actions.push({ op: "note.add", kind: "analysis", url, text: q });
  }

  const codingIds = stackIds.filter((id) => id === "ohmypi" || id === "cmux");
  const ids = codingIds.length ? codingIds : mentionsCmuxOhmypi(q) ? ["ohmypi", "cmux"] : stackIds;
  for (const technologyId of ids) {
    actions.push({ op: "note.add", kind: "stack", technologyId, text: q });
  }

  return dedupeActions(actions);
}

function matchingNotes(question: string, context: CopilotPageContext, notes: OperatorNote[]): OperatorNote[] {
  const q = question.toLowerCase();
  const live = notes.filter((note) => !note.deleted);
  const url = firstGithubUrl(question) ?? context.url?.trim();
  const ids = mentionedStackIds(question);
  return live.filter((note) => {
    if (url && note.kind === "analysis" && notesMatchAnalysis(note, url)) return true;
    if (note.kind === "stack" && note.technologyId && (ids.includes(note.technologyId) || q.includes(note.technologyId))) {
      return true;
    }
    if (note.kind === "analysis" && (q.includes("comet") || q.includes("zeron") || q.includes("xeron"))) {
      return Boolean(note.url && isCometAnalysisUrl(note.url));
    }
    return false;
  });
}

function inferStackPatch(question: string): CopilotAction | undefined {
  const match = question.match(
    /\bmark\s+([a-z0-9-]+)\s+as\s+(active|watching|evaluating|testing|retired|rejected|replaced|cancelled)\b/i,
  );
  if (!match) return undefined;
  const technologyId = match[1].toLowerCase();
  const status = (match[2][0].toUpperCase() + match[2].slice(1).toLowerCase()) as StackStatus;
  if (!STACK.some((item) => item.technologyId === technologyId)) return undefined;
  if (!STACK_STATUSES.includes(status)) return undefined;
  return { op: "stack.patch", technologyId, status };
}

function mentionsCmuxOhmypi(question: string): boolean {
  const q = question.toLowerCase();
  return (
    (q.includes("cmux") || q.includes("ohmypi") || q.includes("omp") || q.includes("oh-my-pi")) &&
    (q.includes("comet") || q.includes("zeron") || q.includes("xeron") || q.includes("prefer"))
  );
}

function firstGithubUrl(question: string): string | undefined {
  const match = question.match(/https?:\/\/github\.com\/[^\s)]+/i);
  return match?.[0]?.replace(/[.,;]+$/, "");
}

function mentionedStackIds(question: string): string[] {
  const q = question.toLowerCase();
  const hits: string[] = [];
  for (const item of STACK) {
    const tech = CATALOG.find((t) => t.id === item.technologyId);
    if (!tech) continue;
    const needles = [tech.id, tech.name, tech.vendor]
      .map((s) => s.toLowerCase())
      .filter((s) => s.length >= 3);
    if (tech.id === "ohmypi") needles.push("omp", "oh-my-pi", "oh my pi");
    if (needles.some((n) => q.includes(n))) hits.push(tech.id);
  }
  return hits;
}

function parseJson(raw: string): unknown {
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

function asDraft(value: unknown): OperatorNoteDraft | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  const kind = obj.kind === "stack" || obj.kind === "analysis" ? obj.kind : null;
  const text = typeof obj.text === "string" ? obj.text.trim() : "";
  if (!kind || !text) return null;
  const technologyId = typeof obj.technologyId === "string" ? obj.technologyId : undefined;
  const url = typeof obj.url === "string" ? obj.url : undefined;
  if (kind === "stack" && !technologyId) return null;
  if (kind === "analysis" && !url) return null;
  return { kind, technologyId, url, text };
}

function asAction(value: unknown): CopilotAction | null {
  if (!value || typeof value !== "object") return null;
  const obj = value as Record<string, unknown>;
  const op = obj.op ?? obj.type;
  if (op === "note.add") {
    const draft = asDraft(obj);
    if (!draft) return null;
    return { op, kind: draft.kind, technologyId: draft.technologyId, url: draft.url, text: draft.text };
  }
  if (op === "note.edit") {
    const id = typeof obj.id === "string" ? obj.id : "";
    const text = typeof obj.text === "string" ? obj.text.trim() : "";
    if (!id || !text) return null;
    return { op, id, text };
  }
  if (op === "note.delete") {
    const id = typeof obj.id === "string" ? obj.id : "";
    if (!id) return null;
    return { op, id };
  }
  if (op === "stack.patch") {
    const technologyId = typeof obj.technologyId === "string" ? obj.technologyId : "";
    if (!technologyId) return null;
    const status = typeof obj.status === "string" && STACK_STATUSES.includes(obj.status as StackStatus)
      ? (obj.status as StackStatus)
      : undefined;
    const decision = typeof obj.decision === "string" ? obj.decision : undefined;
    return {
      op,
      technologyId,
      ...(status ? { status } : {}),
      ...(decision ? { decision } : {}),
      ...(obj.hidden === true ? { hidden: true } : {}),
    };
  }
  return asDraft(obj)
    ? {
        op: "note.add",
        kind: (obj.kind as OperatorNoteKind),
        technologyId: typeof obj.technologyId === "string" ? obj.technologyId : undefined,
        url: typeof obj.url === "string" ? obj.url : undefined,
        text: String(obj.text),
      }
    : null;
}

function dedupeActions(actions: CopilotAction[]): CopilotAction[] {
  const seen = new Set<string>();
  const out: CopilotAction[] = [];
  for (const action of actions) {
    const key = JSON.stringify(action);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(action);
  }
  return out;
}
