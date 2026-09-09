#!/usr/bin/env node
import { getRepository, runTool } from "@ai-stack-observatory/core";
import type { McpToolName } from "@ai-stack-observatory/core";
import { createObservatoryMcpServer } from "@ai-stack-observatory/core/mcp";
import { serveStdio } from "@modelcontextprotocol/server/stdio";

function print(data: unknown): void {
  console.log(typeof data === "string" ? data : JSON.stringify(data, null, 2));
}

async function invoke(name: McpToolName, args: Record<string, unknown> = {}): Promise<void> {
  const result = await runTool(name, args);
  if (!result.ok) {
    console.error(JSON.stringify(result.data, null, 2));
    process.exitCode = 1;
    return;
  }
  print(result.data);
}

function jsonObject(value: string | undefined): Record<string, unknown> {
  if (!value) throw new Error("Provide an explicit JSON object. See observatory help.");
  const parsed: unknown = JSON.parse(value);
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("Arguments must be a JSON object.");
  return parsed as Record<string, unknown>;
}

function required(value: string | undefined, label: string): string {
  if (!value?.trim()) throw new Error(`${label} is required. See observatory help.`);
  return value;
}

async function main(): Promise<void> {
  const [command, ...args] = process.argv.slice(2);
  switch (command) {
    case "inspect":
      if (args.length !== 1) throw new Error("Usage: observatory inspect <GitHub repository URL>");
      return invoke("analyze_repository", { url: required(args[0], "Repository URL") });
    case "search":
      return invoke("search_technology", { q: args.join(" ") });
    case "compare":
      return invoke("compare_tools", { ids: args.flatMap(value => value.split(",")) });
    case "stack":
      if (args[0] === "set" && args.length === 2) return invoke("set_stack_item", jsonObject(args[1]));
      if (args.length) throw new Error("Usage: observatory stack | observatory stack set '<JSON object>'");
      return invoke("get_stack");
    case "radar":
      if (args.length) throw new Error("Usage: observatory radar");
      return invoke("get_watchlist");
    case "watch": {
      if (!args.length) return invoke("get_watchlist");
      const technologyId = required(args[0], "Catalog ID");
      const rationale = required(args[1], "Watch rationale");
      const revisitWhen: string[] = [];
      for (let index = 2; index < args.length; index += 2) {
        if (args[index] !== "--revisit") throw new Error("Usage: observatory watch <id> '<rationale>' --revisit '<condition>'");
        revisitWhen.push(required(args[index + 1], "Revisit condition"));
      }
      if (!revisitWhen.length) throw new Error("Add at least one --revisit condition when saving a watch decision.");
      return invoke("save_decision", { technologyId, recommendation: "WATCH", rationale, revisitWhen });
    }
    case "decide":
      if (args.length !== 1) throw new Error("Usage: observatory decide '<JSON object>'");
      return invoke("save_decision", jsonObject(args[0]));
    case "subscriptions":
      if (args.length) throw new Error("Usage: observatory subscriptions");
      return invoke("get_subscription_cost");
    case "alternatives":
      if (args.length !== 1) throw new Error("Usage: observatory alternatives <catalog id>");
      return invoke("find_alternatives", { id: required(args[0], "Catalog ID") });
    case "advice":
    case "why-ignore":
      if (args.length !== 1) throw new Error("Usage: observatory advice <catalog id>");
      return invoke("get_recommendation", { id: required(args[0], "Catalog ID") });
    case "plan": {
      if (args[0] === "--list" && args.length === 1) {
        print(getRepository().getPlans());
        return;
      }
      const goal = required(args[0], "Quoted stack goal");
      if (goal.startsWith("--")) throw new Error("Usage: observatory plan '<goal>' [--constraint '<constraint>']");
      const constraints: string[] = [];
      for (let index = 1; index < args.length; index += 2) {
        if (args[index] !== "--constraint") throw new Error("Usage: observatory plan '<goal>' [--constraint '<constraint>']");
        constraints.push(required(args[index + 1], "Constraint"));
      }
      return invoke("build_stack", { goal, constraints });
    }
    case "mcp": {
      if (args.length) throw new Error("Usage: observatory mcp");
      await serveStdio(() => createObservatoryMcpServer());
      return;
    }
    case undefined:
    case "help":
    case "--help":
    case "-h":
      console.log(`observatory inspect <GitHub repository URL>
observatory search <query>
observatory compare <id> <id> [up to six catalog IDs]
observatory stack
observatory stack set '<JSON: technologyId, usage, status, lane, notes, preference, monthlyCostUsd>'
observatory alternatives <id>
observatory advice <id>
observatory watch
observatory watch <id> '<rationale>' --revisit '<condition>'
observatory decide '<JSON: technologyId, recommendation, rationale, revisitWhen, basedOnRevision?>'
observatory plan '<goal>' [--constraint '<constraint>']
observatory plan --list
observatory radar
observatory subscriptions
observatory mcp

All commands use the shared persistent catalog (OBSERVATORY_DB_PATH).
Intake and alternative discovery require GitHub access. Stack planning requires OmniRoute.
New stack records require explicit usage/status/lane; omitted cost remains unknown.
Failures return a nonzero exit status. No fixture recommendations are substituted.`);
      return;
    default:
      throw new Error(`Unknown command: ${command}. Run observatory help.`);
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Observatory command failed.");
  process.exitCode = 2;
});
