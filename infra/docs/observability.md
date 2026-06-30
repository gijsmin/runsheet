# Observability

Backend observability is **Sentry** (errors + traces) plus **structured Pino logs** to Docker / journald on the VM, and
`infra/bin/verify`. There is no managed monitoring stack yet (see [`infra/README.md`](../README.md) — "intentionally not
included").

## 1. What's in place

- **Errors / traces:** Sentry in `api` and `worker` (via `@runsheet/observability`).
- **Logs:** structured JSON (Pino) to stdout → Docker → journald on the VM (`docker logs` / `journalctl`). **Never log
  secret values** ([secrets-sops.md](secrets-sops.md)).
- **Health / liveness:** `infra/bin/verify <env>` asserts API `/health`, worker container health, Postgres + Valkey
  reachable, disk, pgBackRest status, and the Docker/UFW firewall rules.

## 2. Signals to watch

| Source | Signal | Why it matters |
| --- | --- | --- |
| api | 5xx rate, request latency (p50/p95/p99) | first sign of a broken deploy or dependency; UX + saturation |
| worker | error count, Valkey **stream pending / lag** (`XPENDING`) | jobs failing or the worker falling behind |
| Postgres | CPU, connections, disk used | saturation, pool exhaustion, disk-full |
| Valkey | memory, connected clients | saturation |
| VM | disk, CPU, pgBackRest status | host health and backup freshness |

## 3. Deferred (intentionally not yet)

- A metrics stack (Prometheus / Grafana / Loki), external uptime checks, SLOs / error budgets, on-call paging, and
  distributed tracing beyond Sentry. Add when traffic and team size justify them.

Operational use of these signals (rollback decisions, event nights) lives in [operations.md](operations.md).
