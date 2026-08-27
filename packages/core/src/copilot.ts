import { detectOverlapClusters } from "./overlap.js";
import { omnirouteConfig, stackBrief } from "./analyze-llm.js";
import {
  CATALOG,
  STACK,
  SUBSCRIPTIONS,
  kpis,
  techById,
} from "./demo-store.js";
import type { StackItem } from "./types.js";
import {
  inferActionsFromQuestion,
  notesBrief,
  parseCopilotActions,
  type CopilotAction,
  type CopilotPageContext,
  type OperatorNote,
} from "./operator-notes.js";
import { runTool } from "./tools.js";

export function answerCopilot(question: string, stack: StackItem[] = STACK): string {
  const q = question.toLowerCase().trim();
  const k = kpis(stack);

  if (!q) {
    return "Ask about a named tool, spend, overlap, memory, or whether something is still in use.";
  }
  if (q.includes("memory") && q.includes("opencode")) {
    return [
      "## Memory vs OpenCode",
      "",
      "- **AgentVault** is the durable agent memory/evidence store.",
      "- **Graft** is the repo context graph (not session memory).",
      "- OpenCode talks to tools via MCP; it does not replace AgentVault.",
    ].join("\n");
  }
  if (q.includes("memory")) {
    const mem = stack.filter((s) => {
      const t = techById(s.technologyId);
      return t?.categories.includes("memory") && (s.status === "Active" || s.status === "Testing");
    });
    const lines = mem.map((s) => {
      const t = techById(s.technologyId);
      return `- **${t?.name ?? s.technologyId}** — ${s.status}. ${s.decision}`;
    });
    return ["## Memory in use", "", ...lines].join("\n");
  }
  if (q.includes("overlap") || q.includes("duplicate") || q.includes("redundant")) {
    const live = stack.filter((s) => s.status === "Active" || s.status === "Testing");
    const clusters = detectOverlapClusters(CATALOG, live);
    const top = clusters[0];
    if (!top) return "No high-overlap clusters in the active overlay.";
    return [
      "## Highest overlap",
      "",
      `**${top.technologyIds.join(", ")}** share ${top.sharedPct}% of listed capabilities.`,
      "",
      "- Coding harnesses (Cursor IDE, Codex CLI, OpenCode, Antigravity, Ohmypi TUI, cmux) are how you write code.",
      "- Agentic runtimes (agentworkforce-runtime) run named personas.",
      "- Overlap inside coding is intentional, not a cancel signal.",
    ].join("\n");
  }
  if (q.includes("cancel") && q.includes("cursor")) {
    return [
      "## Cursor",
      "",
      "If you cancelled Cursor you would lose the IDE-native workflow.",
      "",
      "- Codex, OpenCode, and Ohmypi still cover CLI/TUI coding.",
      "- Advisory only — do not auto-cancel.",
    ].join("\n");
  }
  if (q.includes("spend") || q.includes("paying") || q.includes("cost") || q.includes("subscription")) {
    const rows = SUBSCRIPTIONS.map((s) => `| ${s.technologyId} | $${s.priceUsd} | ${s.cadence} |`).join("\n");
    return [
      "## Listed monthly spend",
      "",
      `**Total: $${k.monthlySpendUsd}**`,
      "",
      "| Item | Amount | Cadence |",
      "| --- | --- | --- |",
      rows,
      "",
      "- Ohmypi and cmux are BYOK / no subscription line.",
      "- Figures are overlay estimates plus operator-stated ElevenLabs and Airtable.",
    ].join("\n");
  }
  if ((q.includes("watch") && q.includes("inactive")) || q.includes("watching")) {
    const watch = stack.filter((s) => s.status === "Watching");
    return watch.length
      ? ["## Watching", "", ...watch.map((s) => `- ${s.technologyId}`)].join("\n")
      : "No watch items.";
  }
  if (q.includes("alternatives") && q.includes("omn")) {
    const alts = runTool("find_alternatives", { id: "omniroute" }).data as { name: string }[];
    return [
      "## Near OmniRoute",
      "",
      ...(alts ?? []).map((a) => `- ${a.name}`),
      "",
      "OpenRouter is rejected as an app router.",
    ].join("\n");
  }
  if (q.includes("openclaw")) {
    return [
      "## OpenClaw",
      "",
      "- **Status:** Replaced / unverified.",
      "- Production persona runtime is **agentworkforce-runtime**.",
      "- Hermes is retired. Do not route traffic to OpenClaw.",
    ].join("\n");
  }

  const named = namedStackHits(q, stack);
  if (named.length === 1) {
    const [item, tech] = named[0];
    return [
      `## ${tech.name}`,
      "",
      `- **Status:** ${item.status} (${item.lane})`,
      `- ${item.decision}`,
    ].join("\n");
  }
  if (named.length > 1 && named.length <= 6) {
    return [
      "## Matching stack items",
      "",
      ...named.map(([item, tech]) => `- **${tech.name}:** ${item.status} — ${item.decision}`),
    ].join("\n");
  }

  return [
    "## Overlay",
    "",
    `- **${k.activeTechnologies}** in use`,
    `- **$${k.monthlySpendUsd}/mo** listed spend`,
    `- **${k.watchList}** watching`,
    "",
    "Ask about a named tool, memory, overlap, spend, or paste a repo URL into Analyze.",
  ].join("\n");
}

function namedStackHits(
  q: string,
  stack: StackItem[] = STACK,
): Array<[typeof STACK[number], NonNullable<ReturnType<typeof techById>>]> {
  const hits: Array<[typeof STACK[number], NonNullable<ReturnType<typeof techById>>]> = [];
  for (const item of stack) {
    const tech = techById(item.technologyId);
    if (!tech) continue;
    const needles = [tech.id, tech.name, tech.vendor].map((s) => s.toLowerCase()).filter((s) => s.length >= 3);
    if (tech.id === "ohmypi") needles.push("omp", "oh-my-pi", "oh my pi");
    if (tech.id === "cmux") needles.push("cmux");
    if (needles.some((n) => q.includes(n))) hits.push([item, tech]);
  }
  return hits;
}

export async function answerCopilotWithLlm(
  question: string,
  opts: {
    fetchImpl?: typeof fetch;
    context?: CopilotPageContext;
    notes?: OperatorNote[];
    stack?: StackItem[];
  } = {},
): Promise<{ answer: string; source: "llm" | "overlay"; actions: CopilotAction[] }> {
  const stack = opts.stack ?? STACK;
  const overlay = answerCopilot(question, stack);
  const heuristic = inferActionsFromQuestion(question, opts.context, opts.notes ?? []);
  const cfg = omnirouteConfig();
  if (!cfg || !question.trim()) {
    return { answer: overlay, source: "overlay", actions: heuristic };
  }

  const fetchImpl = opts.fetchImpl ?? fetch;
  const page = opts.context?.path
    ? `${opts.context.path}${opts.context.url ? ` url=${opts.context.url}` : ""}${
        opts.context.technologyId ? ` tech=${opts.context.technologyId}` : ""
      }`
    : "unknown";

  try {
    const res = await fetchImpl(`${cfg.baseUrl}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: cfg.model,
        stream: false,
        temperature: 0.1,
        messages: [
          {
            role: "system",
            content:
              "You are the AI Stack Observatory copilot. Answer only from the operator overlay and saved notes. Notes are first-class context for every analysis. You may add, edit, or delete notes and change stack statuses when the operator asks. Never invent tools, invoices, or catalog entries. Coding harnesses are not agentic runtimes. Reply in compact GitHub-flavored markdown: short ## headings, bullets, and tables when comparing. Never a wall of prose. Never show raw # markup as plain text. Do not use a single H1.",
          },
          {
            role: "user",
            content: `Question: ${question}

Current screen: ${page}

Overlay hint (use if it already answers):
${overlay}

STACK (id | name | status | categories | decision):
${stackBrief(CATALOG, stack)}

SUBSCRIPTIONS:
${SUBSCRIPTIONS.map((s) => `${s.technologyId} $${s.priceUsd}/${s.cadence}`).join("\n")}

OPERATOR NOTES (id | kind | tech | url | text):
${notesBrief(opts.notes ?? [])}

Rules:
- Treat operator notes as binding context. Quote them when they change a recommendation.
- Do not recommend re-adding Retired/Rejected/Replaced items unless the operator asks to restore them.
- If the overlay does not contain the answer, say so and point to Analyze or My Stack.
- Advisory only; do not tell the operator to cancel a paid seat.
- Prefer cmux + Ohmypi over Comet/Zeron for coding-agent session control.
- If the operator asks to remember, prefer, add, edit, delete, or change a note or stack status, end with exactly one line:
ASO_ACTIONS: [{"op":"note.add"|"note.edit"|"note.delete"|"stack.patch", ...}]
  note.add: {"op":"note.add","kind":"stack"|"analysis","technologyId?":"id","url?":"url","text":"..."}
  note.edit: {"op":"note.edit","id":"note-id","text":"..."}
  note.delete: {"op":"note.delete","id":"note-id"}
  stack.patch: {"op":"stack.patch","technologyId":"id","status":"Active"|"Testing"|"Watching"|"Retired"|"Rejected"|"Replaced","decision?":"..."}
Otherwise end with:
ASO_ACTIONS: []`,
          },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) return { answer: overlay, source: "overlay", actions: heuristic };
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = body.choices?.[0]?.message?.content?.trim();
    if (!content) return { answer: overlay, source: "overlay", actions: heuristic };
    const parsed = parseCopilotActions(content);
    return {
      answer: parsed.answer,
      source: "llm",
      actions: parsed.actions.length ? parsed.actions : heuristic,
    };
  } catch {
    return { answer: overlay, source: "overlay", actions: heuristic };
  }
}
