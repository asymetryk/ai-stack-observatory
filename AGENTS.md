# AI Stack Observatory

Personal control plane for AI infrastructure intelligence and stack decisions.

## Agent Charter

- Follow `.agent_charter/` for work-package lifecycle, North Stars, validation, and routing.
- Repo-specific answers: `.agent_charter/CONFIG.md`.
- If `CONFIG.md` is missing or `setup_complete: false`, run `.agent_charter/SETUP.md` before feature work.

## Product

Know what exists, know what you already have, understand the overlap, and know what is worth your attention.

Recommendations: **USE / EVALUATE / WATCH / IGNORE / REPLACE / RETIRE**.

## Surfaces

- Web: `apps/web`
- Core: `packages/core`
- DB schema: `packages/db`
- CLI: `packages/cli` binary `observatory`
- UAT: K3s A/B, not MBP1 Docker
- Tracker: OpenProject WPs 656–666
- Coordination: Buzz `#observatory`

Do not run Colima, local Docker builds, or local k8s on the operator Mac.
