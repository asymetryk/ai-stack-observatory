# Architecture

```
External sources → ingest → Postgres entity graph
                         ↘ user stack overlay → AI analyst → web / MCP / CLI
```

- `packages/core` — scoring, overlap, ingest adapters, demo store, MCP tools
- `packages/db` — Drizzle schema (Postgres, no graph DB)
- `apps/web` — Next.js App Router, OpenNext Cloudflare
- `packages/cli` — `observatory` binary
- Demo mode runs without `DATABASE_URL` so MBP1 Tier 0 needs no Docker
- K3s A/B is UAT; Cloudflare is production

Scoring (configurable):

```
opportunity = 0.30Δ + 0.20 health + 0.20 compat + 0.10 cost + 0.10 maturity
            − 0.10 switching − 0.20 redundancy
```
