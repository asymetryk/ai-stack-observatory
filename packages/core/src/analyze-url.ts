import { ingestRepository } from "./catalog.js";
import type { CatalogEntry } from "./catalog-types.js";

/** Website, CLI, and MCP analysis all update the same persistent catalog entry. */
export async function analyzeRepository(url: string): Promise<CatalogEntry> {
  return ingestRepository(url);
}
