# Deploying AI Stack Observatory

This guide is for anyone who wants to run their own copy. It has no
dependency on the maintainer's homelab (Tailscale, K3s, OpenProject, etc.);
those are documented at the end only as a reference example.

The app ships a **demo mode** that needs no database and no API keys, so the
fastest paths below get you a working instance in one command.

## Configuration

All configuration is via environment variables. Copy `.env.example` to `.env`
and edit as needed — every value is optional for demo mode.

| Variable | Purpose | Default |
| --- | --- | --- |
| `OPENAI_API_KEY` | Enables live LLM analysis of arbitrary repos. Leave unset for demo mode. | — |
| `OMNIROUTE_API_KEY` | Use an OpenAI-compatible router/gateway instead of OpenAI. | — |
| `OMNIROUTE_BASE_URL` | Base URL of that gateway. | `https://api.openai.com/v1` |
| `OMNIROUTE_MODEL` | Model id to request. | `gpt-4o-mini` |
| `GITHUB_TOKEN` | Raises GitHub API rate limits when analyzing repos. | — |
| `OBSERVATORY_API_KEY` | Bearer token required by the MCP HTTP endpoint. Change it for any public deployment. | `aso_demo` |
| `BASE_PATH` | Serve under a subpath (e.g. `/observatory`) instead of root. Baked at build time. | _(root)_ |
| `DATABASE_URL` | Only used by `drizzle-kit` for schema/migration work — not the demo app. | `postgres://observatory:observatory@localhost:5432/observatory` |

## Option 1 — Docker Compose (recommended)

```bash
docker compose up --build
```

Open [http://localhost:3000](http://localhost:3000) and click **Open demo
stack**. To enable live analysis, put an `OPENAI_API_KEY` in a `.env` file
first. Postgres is optional and only needed for schema work:

```bash
docker compose --profile db up
```

## Option 2 — Docker image directly

```bash
# Serve at root:
docker build -t observatory .
docker run --rm -p 3000:3000 observatory

# Or serve under a subpath:
docker build --build-arg BASE_PATH=/observatory -t observatory .
docker run --rm -p 3000:3000 observatory   # now at http://localhost:3000/observatory
```

## Option 3 — Local Node (development)

```bash
pnpm install
pnpm test
pnpm dev          # http://localhost:3000
```

## Option 4 — Cloudflare (OpenNext)

The web app is configured for [OpenNext on Cloudflare](https://opennext.js.org/cloudflare).
Provide your own account credentials, then:

```bash
export CLOUDFLARE_ACCOUNT_ID=...      # your account id
export CLOUDFLARE_API_TOKEN=...       # a token with Workers permissions
pnpm --filter @ai-stack-observatory/web deploy
```

Edit `apps/web/wrangler.jsonc` to set your own Worker name and any bindings.

## MCP endpoint

The Model Context Protocol server is exposed at `<base-url>/mcp` and requires
`Authorization: Bearer <OBSERVATORY_API_KEY>`. A local stdio server is also
available: `pnpm observatory mcp`.

## Reference: the maintainer's homelab deployment

`deployment/k3s/` contains the maintainer's specific UAT setup (K3s A/B behind
Tailscale + Traefik, an in-cluster `observatory.local` image, and fixed
`nodeSelector`s / NodePorts). It is **operator-specific reference material**,
not a generic deploy target — use the options above for your own instance.
