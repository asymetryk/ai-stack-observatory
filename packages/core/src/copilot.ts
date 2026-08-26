import { detectOverlapClusters } from "./overlap.js";
import { omnirouteConfig, stackBrief } from "./analyze-llm.js";
import {
  CATALOG,
  STACK,
  SUBSCRIPTIONS,
  kpis,
  techById,
} from "./demo-store.js";
import { runTool } from "./tools.js";

export function answerCopilot(question: string): string {
  const q = question.toLowerCase().trim();
  const k = kpis();

  if (!q) {
    return "Ask about a named tool, spend, overlap, memory, or whether something is still in use.";
  }
  if (q.includes("memory") && q.includes("opencode")) {
    return "AgentVault is the durable agent memory/evidence store. Graft is the repo context graph (not session memory). OpenCode talks to tools via MCP; it does not replace AgentVault. Sources: stack decisions.";
  }
  if (q.includes("memory")) {
    const mem = STACK.filter((s) => {
      const t = techById(s.technologyId);
      return t?.categories.includes("memory") && (s.status === "Active" || s.status === "Testing");
    });
    return `Active memory/data: ${mem.map((s) => `${s.technologyId} (${s.status})`).join(", ")}. AgentVault is agent memory; Postgres/Supabase are app databases.`;
  }
  if (q.includes("overlap") || q.includes("duplicate") || q.includes("redundant")) {
    const live = STACK.filter((s) => s.status === "Active" || s.status === "Testing");
    const clusters = detectOverlapClusters(CATALOG, live);
    const top = clusters[0];
    if (!top) return "No high-overlap clusters in the active overlay.";
    return `Highest overlap: ${top.technologyIds.join(", ")} at ${top.sharedPct}% shared capabilities. Coding harnesses (Cursor IDE, Codex CLI, OpenCode quota, Antigravity Gemini, Ohmypi TUI) are a different job from agentic runtimes (agentworkforce-runtime personas). Overlap inside coding is intentional, not a cancel signal.`;
  }
  if (q.includes("cancel") && q.includes("cursor")) {
    return "If you cancelled Cursor you would lose the IDE-native workflow. Codex, OpenCode, and Ohmypi still cover CLI/TUI coding. Advisory only, do not auto-cancel.";
  }
  if (q.includes("spend") || q.includes("paying") || q.includes("cost") || q.includes("subscription")) {
    return `Listed monthly spend overlay is $${k.monthlySpendUsd}: OpenAI/Cursor/Gemini/Kimi/MiniMax estimates plus operator-stated ElevenLabs $20 and Airtable $24. Ohmypi is BYOK with no subscription line.`;
  }
  if ((q.includes("watch") && q.includes("inactive")) || q.includes("watching")) {
    const watch = STACK.filter((s) => s.status === "Watching");
    return watch.length
      ? `Watching: ${watch.map((s) => s.technologyId).join(", ")}.`
      : "No watch items.";
  }
  if (q.includes("alternatives") && q.includes("omn")) {
    const alts = runTool("find_alternatives", { id: "omniroute" }).data as { name: string }[];
    return `Near OmniRoute in catalog: ${(alts ?? []).map((a) => a.name).join(", ")}. OpenRouter is rejected as an app router.`;
  }
  if (q.includes("openclaw")) {
    return "OpenClaw is replaced/unverified. Production persona runtime is agentworkforce-runtime. Hermes is retired. Do not route traffic to OpenClaw.";
  }

  const named = namedStackHits(q);
  if (named.length === 1) {
    const [item, tech] = named[0];
    return `${tech.name} is ${item.status} (${item.lane}). ${item.decision}`;
  }
  if (named.length > 1 && named.length <= 6) {
    return named
      .map(([item, tech]) => `${tech.name}: ${item.status} — ${item.decision}`)
      .join("\n");
  }

  return `Active overlay: ${k.activeTechnologies} in use, $${k.monthlySpendUsd}/mo listed spend, ${k.watchList} watching. Ask about a named tool, memory, overlap, spend, or paste a repo URL into Analyze.`;
}

function namedStackHits(q: string): Array<[typeof STACK[number], NonNullable<ReturnType<typeof techById>>]> {
  const hits: Array<[typeof STACK[number], NonNullable<ReturnType<typeof techById>>]> = [];
  for (const item of STACK) {
    const tech = techById(item.technologyId);
    if (!tech) continue;
    const needles = [tech.id, tech.name, tech.vendor].map((s) => s.toLowerCase()).filter((s) => s.length >= 3);
    if (tech.id === "ohmypi") needles.push("omp", "oh-my-pi", "oh my pi");
    if (needles.some((n) => q.includes(n))) hits.push([item, tech]);
  }
  return hits;
}

export async function answerCopilotWithLlm(
  question: string,
  fetchImpl: typeof fetch = fetch,
): Promise<{ answer: string; source: "llm" | "overlay" }> {
  const overlay = answerCopilot(question);
  const cfg = omnirouteConfig();
  if (!cfg || !question.trim()) return { answer: overlay, source: "overlay" };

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
              "You are the AI Stack Observatory copilot. Answer only from the operator overlay. Never invent tools, invoices, or statuses. Coding harnesses are not agentic runtimes. Be concise.",
          },
          {
            role: "user",
            content: `Question: ${question}

Overlay hint (use if it already answers): ${overlay}

STACK (id | name | status | categories | decision):
${stackBrief(CATALOG, STACK)}

SUBSCRIPTIONS:
${SUBSCRIPTIONS.map((s) => `${s.technologyId} $${s.priceUsd}/${s.cadence}`).join("\n")}

Rules:
- Quote the decision notes. Do not recommend re-adding Retired/Rejected/Replaced items.
- If the overlay does not contain the answer, say so and point to Analyze or My Stack.
- Advisory only; do not tell the operator to cancel a paid seat.`,
          },
        ],
      }),
      signal: AbortSignal.timeout(45_000),
    });
    if (!res.ok) return { answer: overlay, source: "overlay" };
    const body = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const content = body.choices?.[0]?.message?.content?.trim();
    if (!content) return { answer: overlay, source: "overlay" };
    return { answer: content, source: "llm" };
  } catch {
    return { answer: overlay, source: "overlay" };
  }
}
