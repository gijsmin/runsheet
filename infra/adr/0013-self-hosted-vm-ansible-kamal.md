# 0013. Self-hosted VM (AWS EC2) with Ansible + Kamal; retire Cloud Run

## Status

Accepted — 2026-06-29. Supersedes [ADR 0002](0002-use-cloud-run-not-kubernetes.md) (Cloud Run for `api`/`worker`)
and amends [ADR 0001](0001-use-gcp-cloudflare.md) (host platform) and [ADR 0010](0010-separate-marketing-and-dashboard.md)
(only `api`/`worker` moved off Cloud Run; the static frontends stay on Cloudflare Pages). Realised across the
`infra/hosts`, `infra/ansible`, `infra/kamal`, and `infra/bin` trees; the GCP/OpenTofu stack is removed last (ADR 0016).

## Context

Cloud Run + Cloud SQL gave low ops but at a cost and coupling the project no longer wants: per-request/idle billing,
Cloud SQL pricing, GCP-specific deploy plumbing (Artifact Registry, Direct VPC egress, Pub/Sub push), and lock-in.
The backend (`apps/api` Fastify + `apps/worker`) is a pair of plain Node services with existing distroless Dockerfiles —
they do not need a managed serverless platform.

## Decision

Run `api` and `worker` on a single self-hosted **AWS EC2** VM (amd64/x86_64 — DEV is `run-dev`, t3a.medium —
Ubuntu 24.04), provisioned reproducibly
with **Ansible** and deployed with **Kamal** over SSH using the existing distroless images. `api` is fronted by
`kamal-proxy` (TLS, health checks); `worker` is not public and runs a single instance. The platform is deliberately
provider-portable — nothing depends on AWS beyond the VM itself, so Netcup/Hetzner is a host-inventory change. Static
frontends remain on Cloudflare Pages (unchanged). No Kubernetes, ECS, Swarm, or PaaS (Coolify/Dokploy/Portainer).

## Consequences

- Predictable flat-rate cost; full control of the runtime; no serverless cold-start or per-request billing.
- More ops responsibility (patching, backups, monitoring) — mitigated by Ansible reproducibility and pgBackRest.
- `dev` and `prd` are separate VMs with identical Ansible/Kamal config (host inventory differs).
- Migration is staged (ADR 0016): the VM path is proven green before the GCP stack is deleted.

## Alternatives considered

- **Stay on Cloud Run** — rejected: the cost/lock-in motivation stands and the services don't need it.
- **Kubernetes / ECS / Swarm / a PaaS** — rejected: disproportionate operational complexity for two Node services.
- **Namespace the VM stack beside GCP indefinitely** — rejected: the VM becomes the only backend; dual stacks are pure overhead.
