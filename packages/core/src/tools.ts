import { detectOverlapClusters } from "./overlap.js";
import { recommend } from "./scoring.js";
import {
  ANALYSES,
  CATALOG,
  STACK,
  SUBSCRIPTIONS,
  techById,
} from "./demo-store.js";
import type { McpToolName } from "./types.js";

export interface ToolResult {
  name: McpToolName;
  ok: boolean;
  data: unknown;
}

export function runTool(name: McpToolName, args: Record<string, string | undefined> = {}): ToolResult {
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
      return { name, ok: true, data: STACK };
    case "compare_tools": {
      const ids = (args.ids ?? "cursor,codex,opencode,antigravity").split(",");
      const techs = ids.map((id) => techById(id.trim())).filter(Boolean);
      return { name, ok: true, data: techs };
    }
    case "analyze_repository": {
      const url = args.url ?? "https://github.com/example/viking";
      const id = url.toLowerCase().includes("viking")
        ? "viking"
        : CATALOG.find((t) => t.github && url.includes(t.github))?.id ?? "viking";
      const candidate = techById(id)!;
      return {
        name,
        ok: true,
        data: recommend({ candidate, catalog: CATALOG, stack: STACK }),
      };
    }
    case "find_alternatives": {
      const id = args.id ?? "omnroute";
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
        data: recommend({ candidate, catalog: CATALOG, stack: STACK }),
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
        data: STACK.filter((s) => s.status === "Watching"),
      };
    default:
      return { name, ok: false, data: { error: "unknown tool" } };
  }
}

export function overlapReport() {
  return detectOverlapClusters(CATALOG, STACK);
}

export function recentAnalyses() {
  return ANALYSES;
}
