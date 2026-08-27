import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import {
  appendNote,
  applyCopilotActions,
  deleteNote,
  loadLiveStack,
  loadNotes,
  notesFilePath,
  parseOperatorState,
  updateNote,
} from "../lib/notes-store";

const previous = process.env.OPERATOR_NOTES_PATH;

afterEach(() => {
  if (previous === undefined) delete process.env.OPERATOR_NOTES_PATH;
  else process.env.OPERATOR_NOTES_PATH = previous;
});

describe("notes store", () => {
  it("merges seeds and persists an operator note in object format", async () => {
    const dir = await mkdtemp(join(tmpdir(), "aso-notes-"));
    process.env.OPERATOR_NOTES_PATH = join(dir, "notes.json");
    const seed = await loadNotes();
    expect(seed.some((n) => n.id === "seed-comet-cmux")).toBe(true);
    const saved = await appendNote(
      { kind: "stack", technologyId: "cmux", text: "Keep as Ohmypi host." },
      "operator",
    );
    const raw = parseOperatorState(JSON.parse(await readFile(notesFilePath(), "utf8")));
    expect(raw.notes.some((n) => n.id === saved.id)).toBe(true);
    const loaded = await loadNotes();
    expect(loaded.some((n) => n.id === saved.id && n.text.includes("Ohmypi"))).toBe(true);
  });

  it("edits, tombstones, and patches through copilot actions", async () => {
    const dir = await mkdtemp(join(tmpdir(), "aso-notes-"));
    process.env.OPERATOR_NOTES_PATH = join(dir, "notes.json");
    const saved = await appendNote(
      { kind: "stack", technologyId: "ohmypi", text: "Original." },
      "operator",
    );
    const edited = await updateNote(saved.id, "Revised pairing.");
    expect(edited.text).toBe("Revised pairing.");
    await deleteNote("seed-comet-cmux");
    const afterDelete = await loadNotes();
    expect(afterDelete.some((n) => n.id === "seed-comet-cmux")).toBe(false);
    const applied = await applyCopilotActions([
      { op: "stack.patch", technologyId: "cmux", status: "Watching", decision: "Parked by copilot." },
    ]);
    expect(applied.patches[0]?.status).toBe("Watching");
    const stack = await loadLiveStack();
    expect(stack.find((item) => item.technologyId === "cmux")?.status).toBe("Watching");
  });
});
