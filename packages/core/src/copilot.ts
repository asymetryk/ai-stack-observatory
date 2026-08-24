import { detectOverlapClusters } from "./overlap.js";
import {
  CATALOG,
  STACK,
  SUBSCRIPTIONS,
  kpis,
  techById,
} from "./demo-store.js";
import { runTool } from "./tools.js";

export function answerCopilot(question: string): string {
  const q = question.toLowerCase();
  const k = kpis();

  if (q.includes("memory") && q.includes("opencode")) {
    return "Graft is active in your stack and integrates with OpenCode via MCP. Viking is on the watch list (74% overlap with Graft). Sources: Stack Data, MCP Registry.";
  }
  if (q.includes("memory")) {
    const mem = STACK.filter((s) => {
      const t = techById(s.technologyId);
      return t?.categories.includes("memory");
    });
    return `Memory systems: ${mem.map((s) => `${s.technologyId} (${s.status})`).join(", ")}.`;
  }
  if (q.includes("overlap") || q.includes("duplicate") || q.includes("redundant")) {
    const clusters = detectOverlapClusters(CATALOG, STACK);
    const top = clusters[0];
    if (!top) return "No high-overlap clusters detected.";
    return `Highest overlap: ${top.technologyIds.join(", ")} at ${top.sharedPct}% shared capabilities. Keeping multiple coding harnesses can be justified by IDE vs CLI vs provider-native workflows.`;
  }
  if (q.includes("cancel") && q.includes("cursor")) {
    return "If you cancelled Cursor you would lose the IDE-native workflow. Codex and OpenCode still cover CLI/agent coding. Estimated overlap 81% — advisory only, do not auto-cancel.";
  }
  if (q.includes("spend") || q.includes("paying") || q.includes("cost")) {
    return `Monthly AI stack cost is $${k.monthlySpendUsd}. OpenAI $${SUBSCRIPTIONS[0].priceUsd}, Cursor $60, Gemini $20, Kimi $20, other $${k.monthlySpendUsd - 300}. Annualized $${k.monthlySpendUsd * 12}.`;
  }
  if (q.includes("watch") && q.includes("inactive")) {
    return "Watched repositories with cooling momentum: none in the current snapshot. Viking remains high momentum.";
  }
  if (q.includes("alternatives") && q.includes("omn")) {
    const alts = runTool("find_alternatives", { id: "omnroute" }).data as { name: string }[];
    return `Open-source-ish alternatives near OmniRoute: ${(alts ?? []).map((a) => a.name).join(", ")}.`;
  }
  if (q.includes("compete") && q.includes("openclaw")) {
    return "OpenClaw competes most directly with Hermes in the agent-harness category. Both speak MCP.";
  }
  return `You have ${k.activeTechnologies} active technologies, $${k.monthlySpendUsd}/mo spend, ${k.watchList} on the watch list. Ask about memory, overlap, spend, or paste a repo URL into Analyze.`;
}
