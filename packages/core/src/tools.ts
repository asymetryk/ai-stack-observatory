import { z } from "zod";
import { ingestRepository, searchCatalog } from "./catalog.js";
import { compareCatalog, findAlternatives } from "./comparisons.js";
import { getStackAdvice, getWatchlist } from "./stack-advice.js";
import { buildStackPlan, stackPlanRequestSchema } from "./stack-builder.js";
import { getRepository } from "./repository.js";
import { ObservatoryError, type OperatorStackItem } from "./catalog-types.js";
import { RECOMMENDATIONS, STACK_STATUSES, type McpToolName } from "./types.js";

export interface ToolResult {
  name: McpToolName;
  ok: boolean;
  data: unknown;
  status?: number;
}

const id = z.string().trim().min(1).max(300);
const emptyInput = z.object({}).strict();
export const toolInputSchemas = {
  search_technology: z.object({
    q: z.string().trim().max(4000).optional(),
    query: z.string().trim().max(4000).optional(),
    category: z.string().trim().max(100).optional(),
  }).strict(),
  get_stack: emptyInput,
  compare_tools: z.object({ ids: z.union([z.string().trim().min(1).max(2000), z.array(id).min(2).max(6)]) }).strict(),
  analyze_repository: z.object({ url: z.string().trim().min(1).max(2000) }).strict(),
  find_alternatives: z.object({ id }).strict(),
  get_recommendation: z.object({ id }).strict(),
  get_subscription_cost: emptyInput,
  get_watchlist: emptyInput,
  build_stack: stackPlanRequestSchema,
  set_stack_item: z.object({
    technologyId: id,
    usage: z.enum(["current", "previous", "considering"]).optional(),
    status: z.enum(STACK_STATUSES).optional(),
    lane: z.enum(["models", "access", "coding", "agents", "memory", "collab", "ops", "platform", "toolchain"]).optional(),
    monthlyCostUsd: z.number().finite().nonnegative().nullable().optional(),
    decision: z.string().trim().max(8000).optional(),
    notes: z.string().max(8000).optional(),
    preference: z.string().max(8000).optional(),
    replacedBy: id.nullable().optional(),
  }).strict(),
  save_decision: z.object({
    technologyId: id,
    recommendation: z.enum(RECOMMENDATIONS),
    rationale: z.string().trim().min(1).max(8000),
    revisitWhen: z.array(z.string().trim().min(1).max(2000)).min(1).max(30),
    basedOnRevision: z.number().int().nonnegative().optional(),
  }).strict(),
};

export async function runTool(name: McpToolName, args: Record<string, unknown> = {}): Promise<ToolResult> {
  try {
    let data: unknown;
    switch (name) {
      case "search_technology": {
        const input = toolInputSchemas.search_technology.parse(args);
        data = searchCatalog(input.q ?? input.query, input.category);
        break;
      }
      case "get_stack": {
        toolInputSchemas.get_stack.parse(args);
        data = getRepository().getStack();
        break;
      }
      case "compare_tools": {
        const input = toolInputSchemas.compare_tools.parse(args);
        data = compareCatalog(Array.isArray(input.ids) ? input.ids : input.ids.split(","));
        break;
      }
      case "analyze_repository": {
        const input = toolInputSchemas.analyze_repository.parse(args);
        data = await ingestRepository(input.url);
        break;
      }
      case "find_alternatives": {
        const input = toolInputSchemas.find_alternatives.parse(args);
        data = await findAlternatives(input.id);
        break;
      }
      case "get_recommendation": {
        const input = toolInputSchemas.get_recommendation.parse(args);
        const advice = await getStackAdvice(input.id);
        const repository = getRepository();
        const entry = repository.getEntry(input.id)!;
        const savedDecision = repository.getDecisions().find(decision => decision.technologyId === input.id) ?? null;
        data = {
          generalAssessment: entry, advice, savedDecision,
          currentRevision: entry.revision,
          needsReevaluation: savedDecision !== null && savedDecision.basedOnRevision !== entry.revision,
          changesSinceDecision: savedDecision ? repository.getHistory(input.id).filter(revision => revision.revision > savedDecision.basedOnRevision) : [],
        };
        break;
      }
      case "get_subscription_cost": {
        toolInputSchemas.get_subscription_cost.parse(args);
        const items = getRepository().getStack().filter(item => item.usage === "current");
        const unknownIds = items.filter(item => item.monthlyCostUsd === null).map(item => item.technologyId);
        const knownMonthlySubtotal = items.reduce((sum, item) => sum + (item.monthlyCostUsd ?? 0), 0);
        data = {
          monthly: unknownIds.length ? null : knownMonthlySubtotal,
          knownMonthlySubtotal,
          unknownIds, items,
          basis: "Persisted operator-recorded monthly costs for current tools, not verified invoices. Unknown cost is not free; previously used and considering tools are excluded.",
        };
        break;
      }
      case "get_watchlist": {
        toolInputSchemas.get_watchlist.parse(args);
        data = getWatchlist();
        break;
      }
      case "build_stack": {
        data = await buildStackPlan(toolInputSchemas.build_stack.parse(args));
        break;
      }
      case "set_stack_item": {
        const input = toolInputSchemas.set_stack_item.parse(args);
        const repository = getRepository();
        if (!repository.getEntry(input.technologyId)) throw new ObservatoryError("not_found", `Unknown catalog entry: ${input.technologyId}`, 404);
        const previous = repository.getStack().find(item => item.technologyId === input.technologyId);
        if (Object.keys(input).length === 1) throw new ObservatoryError("invalid_request", "Provide at least one explicit stack field to update.");
        const usage = input.usage ?? previous?.usage;
        const status = input.status ?? previous?.status;
        const lane = input.lane ?? previous?.lane;
        if (!usage || !status || !lane) throw new ObservatoryError("invalid_request", "A new stack item requires explicit usage, status and lane; current installation is never assumed.");
        const validStatuses: Record<OperatorStackItem["usage"], readonly string[]> = {
          current: ["Active", "Testing"],
          previous: ["Replaced", "Retired", "Cancelled", "Rejected"],
          considering: ["Evaluating", "Watching", "Rejected"],
        };
        if (!validStatuses[usage].includes(status)) throw new ObservatoryError("invalid_request", `Status ${status} is inconsistent with usage ${usage}. Update both explicitly.`);
        const replacedBy = input.replacedBy === null ? undefined : input.replacedBy ?? previous?.replacedBy;
        if (replacedBy && (replacedBy === input.technologyId || !repository.getEntry(replacedBy))) throw new ObservatoryError("invalid_request", "replacedBy must identify a different known catalog entry.");
        if (replacedBy && (usage !== "previous" || status !== "Replaced")) throw new ObservatoryError("invalid_request", "A recorded replacement requires previous usage and Replaced status; clear replacedBy explicitly when restoring current use.");
        const now = new Date().toISOString();
        const item: OperatorStackItem = {
          ...previous,
          technologyId: input.technologyId, usage, status, lane,
          monthlyCostUsd: input.monthlyCostUsd === undefined ? previous?.monthlyCostUsd ?? null : input.monthlyCostUsd,
          decision: input.decision ?? previous?.decision ?? "",
          notes: input.notes ?? previous?.notes,
          preference: input.preference ?? previous?.preference ?? "",
          replacedBy, decided: now.slice(0, 10), updatedAt: now, source: "Explicit operator update",
        };
        data = repository.saveStackItem(item);
        break;
      }
      case "save_decision": {
        const input = toolInputSchemas.save_decision.parse(args);
        const repository = getRepository();
        const entry = repository.getEntry(input.technologyId);
        if (!entry) throw new ObservatoryError("not_found", `Unknown catalog entry: ${input.technologyId}`, 404);
        if (input.basedOnRevision !== undefined && input.basedOnRevision !== entry.revision) throw new ObservatoryError("revision_conflict", `Catalog revision is now ${entry.revision}. Review it before saving this decision.`, 409);
        data = repository.saveDecision({ ...input, basedOnRevision: entry.revision, updatedAt: new Date().toISOString() });
        break;
      }
      default:
        throw new ObservatoryError("unknown_tool", `Unknown tool: ${name}`, 404);
    }
    return { name, ok: true, data };
  } catch (error) {
    if (error instanceof z.ZodError) return {
      name, ok: false, status: 400,
      data: { code: "invalid_request", error: error.issues.map(issue => `${issue.path.join(".") || "arguments"}: ${issue.message}`).join("; ") },
    };
    if (error instanceof ObservatoryError) return { name, ok: false, status: error.status, data: { code: error.code, error: error.message } };
    return { name, ok: false, status: 500, data: { code: "internal_error", error: "The Observatory operation failed. No fallback result was generated." } };
  }
}
