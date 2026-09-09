---
charter_version: 2
setup_complete: true
setup_completed_at: "2026-08-26"
repo_name: "ai-stack-observatory"
---

# Agent Charter — project config (AI Stack Observatory)

## Work management and discussion

- **wp_status_authority:** `OpenProject`
- **openproject_project:** [Repo: AI Stack Observatory](https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory) (id **52**, identifier `repo-ai-stack-observatory`)
- **openproject_wiki:** https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory/wiki
- **bootstrap_wiki_page:** [Bootstrap](https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory/wiki/bootstrap) (page 348)
- **evidence_log:** OpenProject WP comments/attachments plus [Evidence](https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory/wiki/evidence) (page 350)
- **assumptions_log:** [Assumptions](https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory/wiki/assumptions) (page 349)
- **discussion_authority:** `Buzz`
- **buzz_channel:** `#observatory` (`8006d17e-0dc0-456e-b2dc-d3e459843423`) on Asymetryk Hive `wss://asymetryk-hive.tail21f530.ts.net` (HTTPS `https://asymetryk-hive.tail21f530.ts.net`). Never `buzz-candidate`.
- **buzz_thread_policy:** `one thread per OpenProject WP`
- **buzz_thread_naming:** `WP <id> — <title>`
- **non_project_tracker:** `Baserow`
- **program_work_packages:** 656–666 (moved from AIC project 15 on 2026-08-26)

## Viewport (UI screenshot target — not the host machine)

- **primary_viewport:** `1920x1080`
- **secondary_viewports_mvp:** none
- **browser:** Chrome

## Environments & UAT landing zone

- **uat_host:** `K3s` (`asym-k1` `192.168.68.57` + `asym-k2` `192.168.68.70`)
- **uat_runtime:** `K3s Deployments; Tailscale identity aos in front of lane A`
- **uat_url_or_path:** `https://aos.tail21f530.ts.net/observatory`
- **uat_instances:** |
    aos | Tailscale Serve hostname aos → observatory-a | https://aos.tail21f530.ts.net/observatory
    A | K3s Deployment observatory-a on asym-k1 | https://aos.tail21f530.ts.net/observatory
    B | K3s Deployment observatory-b on asym-k2 | http://192.168.68.70:31502/observatory
    LAN A | NodePort 31501 | http://192.168.68.57:31501/observatory
    LAN B | NodePort 31502 | http://192.168.68.70:31502/observatory
- **uat_manifest_path:** `deployment/k3s/`
- **uat_if_busy:** `spin_new`
- **localhost_default:** false
- **never_local_uat:** true
- **uat_ssh:** `ssh -i ~/.ssh/surface_m1r23ht_ed25519 howard@192.168.68.57` then `sudo -n k3s kubectl`
- **cloudflare_preview:** `ai-stack-observatory-preview`
- **cloudflare_production:** `ai-stack-observatory`
- **preview_env:** `ai-stack-observatory-preview`
- **production_env:** `ai-stack-observatory`
- **promote_order:** `K3s UAT (A/B) → Cloudflare preview (optional) → Cloudflare production`
- **prod_gate:** Human Review + exact-provenance green K3s A/B proof required before Cloudflare production or public GitHub launch

## Model routing

- **plan_review:** OmniRoute `ask --intent plan|review` → `codex/gpt-5.6-sol` (**High**)
- **implement:** OmniRoute `exec --intent implement` → profile `omniroute-terra`; Cursor Cloud workers for fenced WPs
- **bulk:** OmniRoute `exec --intent m3` → MiniMax M3
- **imagegen:** `omniroute-imagegen` → `codex/gpt-5.6-sol` only (North Stars already approved)
- **parent_only:** merge, DoD judgment, integration, architecture lock
- **forbid:** OpenRouter; legacy `imagegen` / `imagegen-cli` / `bare gpt-image-*` for North Stars
- **default_reasoning:** `high`
- **sol_reasoning_default:** `high`

## Design gate

- **human_north_star_approval_required:** false
- **human_final_review_required:** true
- **personas_path:** `docs/north-stars/`
- **persona_threshold:** "approved mockups locked 2026-08-24"

## Engineering

- **test_commands:** `pnpm lint && pnpm typecheck && pnpm test`
- **graft_required:** false
- **branch_pattern:** `wp-<id>-short-slug`
- **merge_style:** `squash-via-pr`
- **secrets_path:** `~/.codex/secrets/`
- **commit_policy:** commit/push when a WP slice is complete (required for origin sync and cloud workers)
- **self_improvement:** `on_commit`
- **skip_mocked_up_for_non_ui:** true
- **circuit_breaker_strikes:** 2

## Waivers

- 2026-08-24: North Stars are the four attached mockups; skip imagegen for Wave 0–3 screens.
- 2026-08-26: Dedicated OpenProject project and Hive `#observatory` created; the 2026-08-24 “defer dedicated project” waiver is closed.

# Machine-readable coordinates for the governed OMP launcher.
# Same project values as the canonical operator configuration above.
work_management:
  project_id: 52
  openproject_project: https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory
  bootstrap_wiki_page: https://openproject.tail21f530.ts.net/projects/repo-ai-stack-observatory/wiki/bootstrap
collaboration:
  buzz_channel: 8006d17e-0dc0-456e-b2dc-d3e459843423
