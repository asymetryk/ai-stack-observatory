# Deployment manifests

> [!IMPORTANT]
> Everything under `deployment/k3s/` is the **maintainer's operator-specific
> reference deployment**, not a generic deploy target. It hardcodes the
> maintainer's homelab: Tailscale MagicDNS hostnames (`a-asymk3` / `b-asymk3`),
> an in-cluster image (`observatory.local/web:uat`, `imagePullPolicy: Never`),
> fixed `nodeSelector`s (`asym-k1` / `asym-k2`), and fixed NodePorts.
>
> To run your own copy, use [`../DEPLOY.md`](../DEPLOY.md) (Docker Compose,
> a plain Docker image, local Node, or Cloudflare). Do not apply these
> manifests to a cluster that is not the maintainer's homelab without
> rewriting the hostnames, image reference, node selectors, and ingress.

## Contents

| Path | What it is |
| --- | --- |
| `k3s/web.yaml` | `observatory-a` / `observatory-b` Deployments, Services (NodePorts 31501/31502), and Traefik Ingresses, served under `/observatory`. |
| `k3s/ingress.yaml` | Shared per-node Tailscale identity sidecars (`a-asymk3` / `b-asymk3`) that front the cluster. |
