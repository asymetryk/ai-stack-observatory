#!/usr/bin/env node
import { analyzeRepository, runTool } from "@ai-stack-observatory/core";

function print(data: unknown) {
  if (typeof data === "string") {
    console.log(data);
    return;
  }
  console.log(JSON.stringify(data, null, 2));
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  switch (cmd) {
    case "inspect": {
      const url = rest[0] ?? "https://github.com/example/viking";
      const { card, source, error } = await analyzeRepository(url);
      console.log(`Recommendation: ${card.recommendation}`);
      console.log(`Source: ${source}`);
      if (card.summary) console.log(`What it is: ${card.summary}`);
      if (card.closestStackTechnologyId) {
        console.log(`Overlap with ${card.closestStackTechnologyId}: ${card.overlapPct}%`);
      } else {
        console.log(
          `Closest substitute: none${card.relatedStackTechnologyId ? ` (related: ${card.relatedStackTechnologyId})` : ""}`,
        );
      }
      console.log(`Migration cost: ${card.switchingCost}`);
      console.log(`Project momentum: ${card.momentum}`);
      if (card.uniqueCapabilities.length) {
        console.log(`Unique capability:\n${card.uniqueCapabilities.join("\n")}`);
      }
      console.log(`Action:\n${card.rationale}`);
      if (error) console.error(`Note: ${error}`);
      return;
    }
    case "compare":
      print(runTool("compare_tools", { ids: rest.join(",") }).data);
      return;
    case "stack":
      print(runTool("get_stack").data);
      return;
    case "radar":
      print(runTool("get_watchlist").data);
      return;
    case "subscriptions":
      print(runTool("get_subscription_cost").data);
      return;
    case "alternatives":
      print(runTool("find_alternatives", { id: rest[0] }).data);
      return;
    case "why-ignore":
      print(runTool("get_recommendation", { id: rest[0] }).data);
      return;
    case "mcp": {
      const { serveStdio } = await import("@modelcontextprotocol/server/stdio");
      const { createObservatoryMcpServer } = await import("@ai-stack-observatory/core/mcp");
      serveStdio(() => createObservatoryMcpServer());
      return;
    }
    case "help":
    default:
      console.log(`observatory inspect <url>
observatory compare graft viking
observatory stack
observatory radar
observatory subscriptions
observatory alternatives openclaw
observatory why-ignore flowise
observatory mcp`);
  }
}

main();
