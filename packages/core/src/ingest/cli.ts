import { writeFileSync } from "node:fs";
import { fetchLandscape } from "./landscape.js";
import { fetchMcpRegistry } from "./mcp-registry.js";

async function main() {
  const [landscape, mcp] = await Promise.all([
    fetchLandscape().catch((err) => {
      console.error("landscape fetch failed", err);
      return { technologies: [], relationships: [] };
    }),
    fetchMcpRegistry().catch((err) => {
      console.error("mcp fetch failed", err);
      return [];
    }),
  ]);
  const snapshot = {
    fetchedAt: new Date().toISOString(),
    landscapeCount: landscape.technologies.length,
    mcpCount: mcp.length,
  };
  writeFileSync(
    new URL("../../../../data/ingest-snapshot.json", import.meta.url),
    JSON.stringify(snapshot, null, 2),
  );
  console.log(JSON.stringify(snapshot, null, 2));
}

main();
