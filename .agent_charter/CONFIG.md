---
setup_complete: true
setup_completed_at: "2026-08-24"
repo_name: "ai-stack-observatory"
---

# Agent Charter — project config (AI Stack Observatory)

## Tracker

- **wp_status_authority:** `OpenProject`
- **wp_status_location:** OpenProject project 15 (AIC) — temporary. Dedicated `ai-stack-observatory` project was `403` for the wiki principal. Program WPs: 656–666. Wiki: [Observatory](https://openproject.tail21f530.ts.net/projects/repo-asymetryk-infrastructure-cortex/wiki/observatory)
- **non_project_tracker:** `Baserow`
- **evidence_log:** OpenProject WP comments/attachments + `docs/evidence/`
- **assumptions_log:** OpenProject wiki [Assumptions](https://openproject.tail21f530.ts.net/projects/repo-asymetryk-infrastructure-cortex/wiki/assumptions)
- **coordination_channel:** Buzz `#observatory` via relay `https://buzz-candidate.tail21f530.ts.net` (NIP-29 group creation pending Howard Buzz client)

## Viewport (UI screenshot target — not the host machine)

- **primary_viewport:** `1920x1080`
- **secondary_viewports_mvp:** none
- **browser:** Chrome

## Environments & UAT landing zone

- **uat_host:** `K3s` (`asym-k1` `192.168.68.57` + `asym-k2` `192.168.68.70`)
- **uat_runtime:** `Kubernetes Deployments with per-lane Tailscale sidecars`
- **uat_url_or_path:** `https://observatory-a.tail21f530.ts.net`
- **uat_instances:** |
    A | K3s Deployment observatory-a | https://observatory-a.tail21f530.ts.net
    B | K3s Deployment observatory-b | https://observatory-b.tail21f530.ts.net
- **uat_manifest_path:** `deployment/k3s/`
- **uat_if_busy:** `spin_new`
- **localhost_default:** false
- **cloudflare_preview:** `ai-stack-observatory-preview`
- **cloudflare_production:** `ai-stack-observatory`
- **promote_order:** `K3s UAT (A/B) → Cloudflare preview (optional) → Cloudflare production`
- **prod_gate:** Human Review + exact-provenance green K3s A/B proof required before Cloudflare production or public GitHub launch

## Model routing

- **plan_review:** OmniRoute `ask --intent plan|review` → `codex/gpt-5.6-sol` (**High**)
- **implement:** OmniRoute `exec --intent implement` → profile `omniroute-terra`; Cursor Cloud workers for fenced WPs
- **bulk:** OmniRoute `exec --intent m3` → MiniMax M3
- **imagegen:** `omniroute-imagegen` → `codex/gpt-5.6-sol` only (North Stars already approved)
- **parent_only:** merge, DoD judgment, integration, architecture lock
- **forbid:** OpenRouter; legacy `imagegen` / `imagegen-cli` / bare `gpt-image-*` for North Stars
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
- 2026-08-24: OpenProject dedicated project deferred; WPs hosted in project 15 until admin creates `ai-stack-observatory`.
