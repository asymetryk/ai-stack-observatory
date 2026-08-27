import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import {
  applyStackPatches,
  createOperatorNote,
  mergeOperatorNotes,
  STACK,
  type CopilotAction,
  type OperatorNote,
  type OperatorNoteDraft,
  type OperatorNoteSource,
  type OperatorState,
  type StackItem,
  type StackPatch,
} from "@ai-stack-observatory/core";

export function notesFilePath(): string {
  if (process.env.OPERATOR_NOTES_PATH) return process.env.OPERATOR_NOTES_PATH;
  if (process.env.NODE_ENV === "production") return "/data/operator-notes.json";
  return join(process.cwd(), "data", "operator-notes.json");
}

function emptyState(): OperatorState {
  return { notes: [], stackPatches: [] };
}

export function parseOperatorState(raw: unknown): OperatorState {
  if (Array.isArray(raw)) {
    return { notes: raw as OperatorNote[], stackPatches: [] };
  }
  if (raw && typeof raw === "object") {
    const obj = raw as Record<string, unknown>;
    return {
      notes: Array.isArray(obj.notes) ? (obj.notes as OperatorNote[]) : [],
      stackPatches: Array.isArray(obj.stackPatches) ? (obj.stackPatches as StackPatch[]) : [],
    };
  }
  return emptyState();
}

async function readStored(): Promise<OperatorState> {
  try {
    const raw = await readFile(notesFilePath(), "utf8");
    return parseOperatorState(JSON.parse(raw) as unknown);
  } catch (err) {
    const code = (err as NodeJS.ErrnoException).code;
    if (code === "ENOENT") return emptyState();
    throw err;
  }
}

async function persist(state: OperatorState): Promise<void> {
  const path = notesFilePath();
  await mkdir(dirname(path), { recursive: true });
  const tmp = `${path}.${process.pid}.tmp`;
  await writeFile(tmp, `${JSON.stringify(state, null, 2)}\n`, "utf8");
  await rename(tmp, path);
}

export async function loadOperatorState(): Promise<OperatorState> {
  const stored = await readStored();
  return {
    notes: mergeOperatorNotes(stored.notes),
    stackPatches: stored.stackPatches,
  };
}

export async function loadNotes(): Promise<OperatorNote[]> {
  return (await loadOperatorState()).notes;
}

export async function loadLiveStack(): Promise<StackItem[]> {
  const { stackPatches } = await loadOperatorState();
  return applyStackPatches(STACK, stackPatches);
}

export async function loadLiveOverlay(): Promise<{
  notes: OperatorNote[];
  stack: StackItem[];
  stackPatches: StackPatch[];
}> {
  const state = await loadOperatorState();
  return {
    notes: state.notes,
    stack: applyStackPatches(STACK, state.stackPatches),
    stackPatches: state.stackPatches,
  };
}

export async function appendNote(
  draft: OperatorNoteDraft,
  source: OperatorNoteSource,
): Promise<OperatorNote> {
  const note = createOperatorNote(draft, source);
  const stored = await readStored();
  stored.notes = [...stored.notes.filter((item) => item.id !== note.id), note];
  await persist(stored);
  return note;
}

export async function updateNote(id: string, text: string): Promise<OperatorNote> {
  const trimmed = text.trim();
  if (!trimmed) throw new Error("note text required");
  const stored = await readStored();
  const current =
    mergeOperatorNotes(stored.notes).find((note) => note.id === id) ??
    stored.notes.find((note) => note.id === id);
  if (!current || current.deleted) throw new Error("note not found");
  const updated: OperatorNote = {
    ...current,
    text: trimmed,
    updatedAt: new Date().toISOString(),
    deleted: undefined,
  };
  stored.notes = [...stored.notes.filter((note) => note.id !== id), updated];
  await persist(stored);
  return updated;
}

export async function deleteNote(id: string): Promise<void> {
  const stored = await readStored();
  const current =
    mergeOperatorNotes(stored.notes).find((note) => note.id === id) ??
    stored.notes.find((note) => note.id === id);
  const tombstone: OperatorNote = current
    ? { ...current, deleted: true, updatedAt: new Date().toISOString(), text: current.text }
    : {
        id,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        kind: "stack",
        text: "",
        source: "operator",
        deleted: true,
      };
  stored.notes = [...stored.notes.filter((note) => note.id !== id), tombstone];
  await persist(stored);
}

export async function upsertStackPatch(patch: StackPatch): Promise<StackPatch> {
  const stored = await readStored();
  const previous = stored.stackPatches.find((item) => item.technologyId === patch.technologyId);
  const next: StackPatch = { ...previous, ...patch };
  stored.stackPatches = [
    ...stored.stackPatches.filter((item) => item.technologyId !== patch.technologyId),
    next,
  ];
  await persist(stored);
  return next;
}

export async function applyCopilotActions(actions: CopilotAction[]): Promise<{
  savedNotes: OperatorNote[];
  editedNotes: OperatorNote[];
  deletedIds: string[];
  patches: StackPatch[];
}> {
  const savedNotes: OperatorNote[] = [];
  const editedNotes: OperatorNote[] = [];
  const deletedIds: string[] = [];
  const patches: StackPatch[] = [];
  for (const action of actions) {
    if (action.op === "note.add") {
      try {
        savedNotes.push(
          await appendNote(
            {
              kind: action.kind,
              technologyId: action.technologyId,
              url: action.url,
              text: action.text,
            },
            "copilot",
          ),
        );
      } catch {
        // Invalid draft from the model — keep the answer.
      }
    } else if (action.op === "note.edit") {
      try {
        editedNotes.push(await updateNote(action.id, action.text));
      } catch {
        // Unknown note id from the model.
      }
    } else if (action.op === "note.delete") {
      await deleteNote(action.id);
      deletedIds.push(action.id);
    } else if (action.op === "stack.patch") {
      patches.push(
        await upsertStackPatch({
          technologyId: action.technologyId,
          status: action.status,
          decision: action.decision,
          hidden: action.hidden,
        }),
      );
    }
  }
  return { savedNotes, editedNotes, deletedIds, patches };
}
