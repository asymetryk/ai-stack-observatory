# AI Stack Observatory

**Know what exists, know what you already have, understand the overlap, and know what is worth your attention.**

Paste a GitHub repository URL to create a persistent catalog entry with primary-document evidence, a primary job/category, secondary capabilities, and explicit unknowns. Compare same-job alternatives without treating terminals, multiplexers, and agent workspaces as interchangeable.

General assessments remain separate from **My Stack** preferences and **USE / EVALUATE / WATCH / IGNORE / REPLACE / RETIRE** advice. Saved decisions retain revisit conditions and the catalog revision they assessed. The greenfield planner proposes required/optional components and connections; it does not invent a fallback when the configured intelligence backend is unavailable.

## Screenshots

![Overview](docs/evidence/overview-1920x1080.png)
![Analyze Viking](docs/evidence/analyze-viking-1920x1080.png)

## Runtime and validation

Use Node.js 22 with `node:sqlite` and pnpm. Run the configured gates on the remote build lane:

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm typecheck && pnpm test
pnpm --filter @ai-stack-observatory/web build
```

The shared UAT entrypoint is [https://aos.tail21f530.ts.net/observatory](https://aos.tail21f530.ts.net/observatory). A/B runtime manifests live in `deployment/k3s/`; WP747 has an isolated candidate namespace and separate persistent data volume. Candidate readiness is not production approval.

Never run operator-Mac localhost UAT, `next dev`, Colima, or local Docker/Kubernetes. Preserve the occupied UAT lane, source/runtime digests, and rollback identity. Promote only after deployed UAT evidence and human review.

Set `OBSERVATORY_DB_PATH` to a durable writable SQLite path shared by web and CLI processes on the same host/volume. Intake, revisions, operator notes/preferences, decisions, and plans survive process restart. The existing operator overlay seeds an empty store once; later writes are not replaced by fixtures. SQLite is a single-volume deployment contract, not a distributed multi-writer database.

Set `OMNIROUTE_API_KEY`, `OMNIROUTE_BASE_URL`, and `OMNIROUTE_MODEL` for cited document assessment and planning. `GITHUB_TOKEN` is optional for GitHub access/rate limits. Without intelligence, intake retains real metadata and explicitly reports incomplete assessment; planning fails without saving a plan. See `.env.example`.

## CLI

```bash
pnpm observatory inspect https://github.com/hydra-db/hydradb
pnpm observatory search hydradb
pnpm observatory compare github:hydra-db/hydradb github:neo4j/neo4j
pnpm observatory stack
pnpm observatory advice github:hydra-db/hydradb
pnpm observatory plan 'A self-hosted graph evaluation workstation' --constraint 'Linux desktop'
pnpm observatory plan --list
```

## MCP

Real Model Context Protocol server (Streamable HTTP + stdio), not a homemade REST wrapper.

Remote shared UAT: `https://aos.tail21f530.ts.net/observatory/mcp`. The existing demo bearer `aso_demo` is for trusted private UAT only; it is not a production authentication boundary.

```json
{
  "mcpServers": {
    "ai-stack-observatory": {
      "url": "https://aos.tail21f530.ts.net/observatory/mcp",
      "headers": { "Authorization": "Bearer aso_demo" }
    }
  }
}
```

Stdio from the configured runtime: `pnpm observatory mcp`. Set the same `OBSERVATORY_DB_PATH` as the website to expose the same persisted knowledge; a separate machine/path creates a separate store.

Tools: `search_technology`, `get_stack`, `compare_tools`, `analyze_repository`, `find_alternatives`, `get_recommendation`, `get_subscription_cost`, `get_watchlist`, `build_stack`, `set_stack_item`, `save_decision`.

## Data

Catalog seed reuses the [AI Agent Infrastructure Landscape](https://github.com/MrPeppersDev/agent-infrastructure-landscape) (CC-BY-4.0) and the [official MCP Registry](https://registry.modelcontextprotocol.io). See [data/ATTRIBUTION.md](data/ATTRIBUTION.md).

Submitted repositories and primary documents are untrusted data; ingestion fetches bounded metadata/docs and never installs or executes submitted code. Documented author claims, inference, unknowns, and independently measured findings are distinct; this intake performs no performance benchmarks. Bolt connectivity does not prove Neo4j drop-in compatibility. Potential planner alternatives share a known primary job only and still need license, deployment, and constraint review.

## Architecture

Next.js App Router/Node standalone runtime → shared `packages/core` services → persistent SQLite repository. Web, MCP, and CLI consume those services. The earlier Drizzle/Postgres schema remains in `packages/db` but is not the discovery catalog data plane; no automatic Postgres migration is implied. See [architecture](docs/architecture.md).

## License

MIT. Landscape data remains CC-BY-4.0.
