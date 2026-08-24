import type { Technology } from "../types.js";

export interface McpRegistryServer {
  name?: string;
  description?: string;
  repository?: { url?: string };
  version?: string;
}

export function mapMcpServer(server: McpRegistryServer): Technology {
  const name = server.name || "unnamed-mcp";
  const id = name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  return {
    id,
    name,
    vendor: name.split("/")[0] ?? name,
    description: server.description || "MCP server from the official registry.",
    github: server.repository?.url,
    categories: ["mcp-server"],
    capabilities: { mcp: "yes", api: "yes" },
    openSource: true,
    deployment: "hybrid",
    health: {
      momentum: "medium",
      maturity: "early-growth",
      switchingCost: "low",
      adoption: "rising",
    },
  };
}

export async function fetchMcpRegistry(
  url = "https://registry.modelcontextprotocol.io/v0.1/servers?limit=50",
): Promise<Technology[]> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`MCP registry HTTP ${res.status}`);
  const body = (await res.json()) as {
    servers?: McpRegistryServer[];
    items?: McpRegistryServer[];
  };
  const servers = body.servers ?? body.items ?? [];
  return servers.map(mapMcpServer);
}
