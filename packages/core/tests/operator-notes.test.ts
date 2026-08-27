import { describe, expect, it } from "vitest";
import {
  applyStackPatches,
  createOperatorNote,
  inferActionsFromQuestion,
  inferNotesFromQuestion,
  mergeOperatorNotes,
  notesForAnalysis,
  notesForStackItem,
  parseCopilotActions,
  parseCopilotNoteTrailer,
  SEED_OPERATOR_NOTES,
} from "../src/operator-notes.js";
import { STACK } from "../src/demo-store.js";
import { buildJudgePrompt } from "../src/analyze-llm.js";
import type { GithubSnapshot } from "../src/ingest/github.js";

describe("operator notes", () => {
  it("attaches the Comet seed note to zeronsh/comet and Xeron aliases", () => {
    const notes = mergeOperatorNotes([]);
    expect(notesForAnalysis(notes, "https://github.com/zeronsh/comet")[0]?.id).toBe("seed-comet-cmux");
    expect(notesForAnalysis(notes, "https://github.com/zeronsh/comet-native")[0]?.text).toMatch(/cmux/i);
    expect(notesForAnalysis(notes, "https://github.com/XeronSH/comet")[0]?.id).toBe("seed-comet-cmux");
    expect(notesForStackItem(notes, "ohmypi").some((n) => n.id === "seed-ohmypi-cmux")).toBe(true);
  });

  it("parses an ASO_NOTE trailer out of a copilot answer", () => {
    const raw = `## Preference\n\nKeep cmux + Ohmypi.\n\nASO_NOTE: {"kind":"analysis","url":"https://github.com/zeronsh/comet","text":"Prefer cmux with Ohmypi"}`;
    const parsed = parseCopilotNoteTrailer(raw);
    expect(parsed.answer).toContain("Keep cmux");
    expect(parsed.answer).not.toContain("ASO_NOTE");
    expect(parsed.drafts).toEqual([
      {
        kind: "analysis",
        url: "https://github.com/zeronsh/comet",
        text: "Prefer cmux with Ohmypi",
      },
    ]);
  });

  it("infers stack and analysis notes from a preference utterance", () => {
    const drafts = inferNotesFromQuestion(
      "I wouldn't need to use something like Xeron because right now I prefer using cmux with Ohmypi",
      { path: "/analyze", url: "https://github.com/zeronsh/comet" },
    );
    expect(drafts.some((d) => d.kind === "analysis" && d.url?.includes("zeronsh/comet"))).toBe(true);
    expect(drafts.some((d) => d.kind === "stack" && d.technologyId === "ohmypi")).toBe(true);
    expect(drafts.some((d) => d.kind === "stack" && d.technologyId === "cmux")).toBe(true);
  });

  it("does not treat a lookup question as a note", () => {
    expect(inferNotesFromQuestion("What is Ohmypi versus Cursor?")).toEqual([]);
  });

  it("creates a stack note", () => {
    const note = createOperatorNote(
      { kind: "stack", technologyId: "ohmypi", text: "Keep with cmux." },
      "operator",
      new Date("2026-08-26T12:00:00Z"),
    );
    expect(note.kind).toBe("stack");
    expect(note.source).toBe("operator");
    expect(SEED_OPERATOR_NOTES.length).toBeGreaterThan(0);
  });

  it("parses ASO_ACTIONS including type aliases", () => {
    const parsed = parseCopilotActions(
      `## Done\n\nUpdated the overlay.\n\nASO_ACTIONS: [{"type":"note.delete","id":"seed-comet-cmux"},{"op":"stack.patch","technologyId":"cmux","status":"Active"}]`,
    );
    expect(parsed.answer).toContain("Updated the overlay");
    expect(parsed.answer).not.toContain("ASO_ACTIONS");
    expect(parsed.actions).toEqual([
      { op: "note.delete", id: "seed-comet-cmux" },
      { op: "stack.patch", technologyId: "cmux", status: "Active" },
    ]);
  });

  it("applies stack patches without mutating the catalog baseline", () => {
    const patched = applyStackPatches(STACK, [{ technologyId: "cmux", status: "Watching", decision: "Parked." }]);
    expect(STACK.find((item) => item.technologyId === "cmux")?.status).not.toBe("Watching");
    expect(patched.find((item) => item.technologyId === "cmux")).toMatchObject({
      status: "Watching",
      decision: "Parked.",
    });
  });

  it("hides patched-away stack items", () => {
    const patched = applyStackPatches(STACK, [{ technologyId: "cmux", hidden: true }]);
    expect(patched.some((item) => item.technologyId === "cmux")).toBe(false);
  });

  it("drops seed notes when a tombstone is stored", () => {
    const notes = mergeOperatorNotes([
      {
        id: "seed-comet-cmux",
        createdAt: "2026-08-26T00:00:00.000Z",
        kind: "analysis",
        url: "https://github.com/zeronsh/comet",
        text: "",
        source: "operator",
        deleted: true,
      },
    ]);
    expect(notes.some((note) => note.id === "seed-comet-cmux")).toBe(false);
  });

  it("infers note delete and stack patch from operator speech", () => {
    const notes = mergeOperatorNotes([]);
    const deleted = inferActionsFromQuestion("Delete the Comet note", { url: "https://github.com/zeronsh/comet" }, notes);
    expect(deleted).toEqual([{ op: "note.delete", id: "seed-comet-cmux" }]);
    expect(inferActionsFromQuestion("mark cmux as watching")).toEqual([
      { op: "stack.patch", technologyId: "cmux", status: "Watching" },
    ]);
  });

  it("puts operator notes into the analysis judge prompt", () => {
    const snapshot: GithubSnapshot = {
      owner: "zeronsh",
      repo: "comet",
      htmlUrl: "https://github.com/zeronsh/comet",
      description: "coding agent",
      homepage: null,
      stars: 10,
      forks: 0,
      openIssues: 0,
      pushedAt: "2026-08-01T00:00:00Z",
      license: "MIT",
      language: "TypeScript",
      topics: [],
      defaultBranch: "main",
      readmeExcerpt: "Comet is a coding agent control plane.",
    };
    const prompt = buildJudgePrompt(snapshot, "cmux | cmux | Active | coding-harness | multiplexer", "Prefer cmux with Ohmypi");
    expect(prompt).toContain("OPERATOR NOTES");
    expect(prompt).toContain("Prefer cmux with Ohmypi");
  });
});
