# 0002. Use Cloud Run, not Kubernetes

## Status

Accepted — 2026-05-28

> Amended 2026-05-29 by [ADR 0010](0010-separate-marketing-and-dashboard.md): the frontends (`web` marketing,
> `dashboard`) are no longer Cloud Run services — they are static Cloudflare Pages. Only `api` and `worker` run on
> Cloud Run.

## Context

Backend services (`api`, `worker`) need a runtime. The team is small and cost-sensitive. GKE adds control-plane cost
and operational burden we don't want. (The public frontends are static and hosted on Cloudflare Pages — see
[ADR 0010](0010-separate-marketing-and-dashboard.md).)

## Decision

Run **`api` and `worker`** on **Cloud Run**. No GKE/Kubernetes. The frontends (`web`, `dashboard`) are not on Cloud
Run — they are static Cloudflare Pages projects ([ADR 0010](0010-separate-marketing-and-dashboard.md)).

## Consequences

- Scale-to-zero in dev; pay-per-use; minimal ops.
- Cloud Run constraints accepted: request/timeout model, Pub/Sub **push** for the worker, Direct VPC egress for private
  Cloud SQL.
- Plain Docker images keep portability to other container platforms.

## Alternatives considered

- **GKE Autopilot** — still more cost/complexity than justified now.
- **VMs (Compute Engine)** — more undifferentiated ops (patching, process management).
