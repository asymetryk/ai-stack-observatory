# Architecture

```text
GitHub metadata + primary documents → bounded intake + cited assessment
                                   → canonical SQLite catalog + revision history
Operator notes/preferences/decisions → shared comparison/advice/planning services
                                    → website / MCP / CLI
```

- `packages/core` owns intake, evidence, category discovery, comparisons, stack advice, planning, and MCP tool behavior.
- `packages/core/src/repository.ts` owns the synchronous SQLite repository and atomic schema initialization. `OBSERVATORY_DB_PATH` selects the durable file. WAL, busy timeout, foreign keys, and transactional catalog revisions support the single-volume runtime.
- The pre-existing operator overlay seeds an empty repository once. Current/previous/considering usage, explicit preferences, nullable costs, decisions, and saved plans are persisted rather than regenerated from demo fixtures.
- `packages/db` retains the earlier Drizzle/Postgres schema; it is not used by the discovery catalog. Existing Postgres data is not automatically migrated.
- `apps/web` is Next.js App Router with a Node standalone build and `/observatory` basePath in UAT. `packages/cli` and the HTTP/stdio MCP adapters invoke the same core services and repository contract.

## Evidence and identity

GitHub URLs are normalized and validated; canonical repository identity reuses entries across repeated intake and repository renames. Fetches are bounded, use GitHub/primary-document sources, and never execute submitted code. Metadata-only/unavailable assessment states are visible rather than replaced by invented recommendations.

Facts distinguish documented claims, inference, measured findings, and unknowns. Assessment output selects immutable source-quote IDs; the server resolves and verifies the cited excerpts. No independent performance measurements occur during intake. Reanalysis records meaningful field changes and the assessed revision; saved decisions can become stale without losing their rationale or revisit conditions.

## Comparison and planning

One known primary job/category determines potential substitute eligibility; secondary capabilities and form factors describe overlap without implying interchangeability. A terminal emulator, multiplexer, and agent workspace may complement each other. Comparison criteria use cited facts and retain unknown values.

Greenfield planning requires the configured OmniRoute backend. The model proposes selected components, connections, and unresolved choices against a bounded persisted-catalog context. The server rejects unknown IDs, invalid citations, disconnected components, circular dependencies, and required-to-optional dependencies. It derives potential alternatives through the shared same-job catalog rule, excludes selected/unknown-category entries, and explicitly leaves alternative constraint review unresolved. Proposed integrations are inference, not tested compatibility. Backend failures save no fallback plan.

## Deployment contract

Node.js 22 and a durable writable SQLite volume are required. This is a single-volume deployment, not a distributed SQLite or stateless Cloudflare data plane. Web and CLI must use the same database path/volume for parity.

K3s A/B is shared UAT; WP747 uses an isolated namespace, source/runtime digests, bounded build/browser workloads, and separate persistent data. Validate the deployed candidate at 1920×1080 in Chrome, then verify restart persistence and actual MCP/CLI calls. Preserve occupied lanes and rollback identities. Cloudflare production/public launch remains human-review and exact-provenance UAT gated; the Node/SQLite runtime cannot be promoted as a stateless worker unchanged.
