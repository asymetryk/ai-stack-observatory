#!/usr/bin/env node
import { runTool } from "@ai-stack-observatory/core";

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
      const result = runTool("analyze_repository", { url });
      const card = result.data as {
        recommendation: string;
        overlapPct: number;
        closestStackTechnologyId: string | null;
        switchingCost: string;
        momentum: string;
        uniqueCapabilities: string[];
        rationale: string;
      };
      console.log(`Recommendation: ${card.recommendation}`);
      console.log(`Overlap with ${card.closestStackTechnologyId}: ${card.overlapPct}%`);
      console.log(`Migration cost: ${card.switchingCost}`);
      console.log(`Project momentum: ${card.momentum}`);
      console.log(`Unique capability:\n${card.uniqueCapabilities.join("\n")}`);
      console.log(`Action:\n${card.rationale}`);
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
    case "help":
    default:
      console.log(`observatory inspect <url>
observatory compare graft viking
observatory stack
observatory radar
observatory subscriptions
observatory alternatives openclaw
observatory why-ignore flowise`);
  }
}

main();
