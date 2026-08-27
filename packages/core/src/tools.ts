import { detectOverlapClusters } from "./overlap.js";
import { recommend } from "./scoring.js";
import { candidateForAnalysis } from "./analyze-url.js";
import {
  ANALYSES,
  CATALOG,
  STACK,
  SUBSCRIPTIONS,
  techById,
} from "./demo-store.js";
import type { OperatorNote } from "./operator-notes.js";
import type { McpToolName, StackItem } from "./types.js";

export interface ToolResult {
  name: McpToolName;
  ok: boolean;
  data: unknown;
}

export interface ToolOverlay {
  stack?: StackItem[];
  notes?: OperatorNote[];
}

export function runTool(
  name: McpToolName,
  args: Record<string, string | undefined> = {},
  overlay: ToolOverlay = {},
): ToolResult {
  const stack = overlay.stack ?? STACK;
  switch (name) {
    case "search_technology": {
      const q = (args.q ?? args.query ?? "").toLowerCase();
      const hits = CATALOG.filter(
        (t) =>
          t.name.toLowerCase().includes(q) ||
          t.id.includes(q) ||
          t.categories.some((c) => c.includes(q)),
      );
      return { name, ok: true, data: hits.slice(0, 20) };
    }
    case "get_stack":
      return { name, ok: true, data: stack };
    case "compare_tools": {
      const ids = (args.ids ?? "cursor,codex,opencode,antigravity").split(",");
      const techs = ids.map((id) => techById(id.trim())).filter(Boolean);
      return { name, ok: true, data: techs };
    }
    case "analyze_repository": {
      const url = args.url ?? "https://github.com/example/viking";
      const candidate = candidateForAnalysis(url);
      return {
        name,
        ok: true,
        data: recommend({ candidate, catalog: CATALOG, stack }),
      };
    }
    case "find_alternatives": {
      const id = args.id ?? "omniroute";
      const tech = techById(id);
      const alts = CATALOG.filter(
        (t) => t.id !== id && tech && t.categories.some((c) => tech.categories.includes(c)),
      );
      return { name, ok: true, data: alts.slice(0, 8) };
    }
    case "get_recommendation": {
      const id = args.id ?? "viking";
      const candidate = techById(id);
      if (!candidate) return { name, ok: false, data: { error: "unknown technology" } };
      return {
        name,
        ok: true,
        data: recommend({ candidate, catalog: CATALOG, stack }),
      };
    }
    case "get_subscription_cost":
      return {
        name,
        ok: true,
        data: {
          monthly: SUBSCRIPTIONS.reduce((s, x) => s + x.priceUsd, 0),
          items: SUBSCRIPTIONS,
        },
      };
    case "get_watchlist":
      return {
        name,
        ok: true,
        data: stack.filter((s) => s.status === "Watching" || s.status === "Evaluating"),
      };
    default:
      return { name, ok: false, data: { error: "unknown tool" } };
  }
}

export function overlapReport(stack: StackItem[] = STACK) {
  return detectOverlapClusters(CATALOG, stack);
}

export function recentAnalyses() {
  return ANALYSES;
}
