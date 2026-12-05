# AI Stack Observatory

**Know what exists, know what you already have, understand the overlap, and know what is worth your attention.**

This is not another AI tools directory. Paste a GitHub URL. In under 60 seconds you get a **USE / EVALUATE / WATCH / IGNORE / REPLACE / RETIRE** recommendation against *your* stack — with overlap %, closest existing tool, and “reevaluate if” triggers.

The north-star reply is: *Interesting, but you don't need this.*

## Screenshots

![Overview](docs/evidence/overview-1920x1080.png)
![Analyze Viking](docs/evidence/analyze-viking-1920x1080.png)

## Demo

```bash
pnpm install
pnpm test
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) then **Open demo stack**. Try Analyze with `https://github.com/example/viking` — you should see **WATCH**, 74% overlap with Graft, 87% confidence.

## Deploy

Run your own copy in one command — see [DEPLOY.md](DEPLOY.md) for all options:

```bash
docker compose up --build   # http://localhost:3000, demo mode, no config needed
```

Postgres is optional (only `drizzle-kit` schema work needs it): `docker compose --profile db up`.

## CLI

```bash
pnpm observatory inspect https://github.com/example/viking
```

## MCP

Real Model Context Protocol server (Streamable HTTP + stdio), not a homemade REST wrapper.

Your instance exposes it at `<base-url>/mcp` (e.g. `http://localhost:3000/mcp` when self-hosting), authenticated with `Authorization: Bearer <OBSERVATORY_API_KEY>`:

```json
{
  "mcpServers": {
    "ai-stack-observatory": {
      "url": "http://localhost:3000/mcp",
      "headers": { "Authorization": "Bearer aso_demo" }
    }
  }
}
```

Local stdio from this repo: `pnpm observatory mcp`. (The maintainer's own instance runs on K3s at `http://192.168.68.57:31501/observatory/mcp`.)

Tools: `search_technology`, `get_stack`, `compare_tools`, `analyze_repository`, `find_alternatives`, `get_recommendation`, `get_subscription_cost`, `get_watchlist`.

## Data

Catalog seed reuses the [AI Agent Infrastructure Landscape](https://github.com/MrPeppersDev/agent-infrastructure-landscape) (CC-BY-4.0) and the [official MCP Registry](https://registry.modelcontextprotocol.io). See [data/ATTRIBUTION.md](data/ATTRIBUTION.md).

## Architecture

Next.js App Router + Drizzle/Postgres + recommendation engine in `packages/core`. Deploy: OpenNext on Cloudflare. UAT: K3s A/B (`observatory-a` / `observatory-b`).

## License

MIT. Landscape data remains CC-BY-4.0.
