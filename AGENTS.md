# AI Stack Observatory

Personal control plane for AI infrastructure intelligence and stack decisions.

## Agent Charter

- Follow `.agent_charter/` for OpenProject work packages and Wiki knowledge, Buzz discussion threads, North Stars, validation, routing, and promote order.
- Repo-specific OpenProject and Buzz locations and other answers: `.agent_charter/CONFIG.md`.
- If `CONFIG.md` is missing or `setup_complete: false`, run `.agent_charter/SETUP.md` before feature work.
- Viewport: see CONFIG `primary_viewport` (1920×1080).
- UAT / promote: see CONFIG. Browser: Chrome.

## Product

Know what exists, know what you already have, understand the overlap, and know what is worth your attention.

Recommendations: **USE / EVALUATE / WATCH / IGNORE / REPLACE / RETIRE**.

## Surfaces

- Web: `apps/web`
- Core: `packages/core`
- DB schema: `packages/db`
- CLI: `packages/cli` binary `observatory`
- UAT: Tailscale `https://aos.tail21f530.ts.net/observatory` (K3s lane A). LAN A/B: `http://192.168.68.57:31501/observatory` and `http://192.168.68.70:31502/observatory`. Never local UAT, `next dev`, Colima, or Docker on the operator Mac. SSH: `ssh -i ~/.ssh/surface_m1r23ht_ed25519 howard@192.168.68.57` then `sudo -n k3s kubectl`.
- Tracker: OpenProject [Repo: AI Stack Observatory](https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory) (id 52), WPs 656–666
- Coordination: Asymetryk Hive `#observatory` (`8006d17e-0dc0-456e-b2dc-d3e459843423`, `wss://asymetryk-hive.tail21f530.ts.net`). Never `buzz-candidate`.

Do not run Colima, local Docker builds, or local k8s on the operator Mac.
