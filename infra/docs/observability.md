# Observability

Cloud Logging + Monitoring (built into the dev/prd projects). This doc lists the **baseline** dashboards and alerts to
add later — **document now, implement later** (no monitoring config is created in this pass).

## 1. Baseline signals (Decided to add later)

| Source | Signal | Why it matters |
| --- | --- | --- |
| Cloud Run | **5xx rate** (per service) | First sign of a broken deploy or dependency. |
| Cloud Run | **Request latency** (p50/p95/p99) | UX + saturation indicator. |
| Cloud Run | **Instance count** | Cost + scaling behavior; cold-start frequency. |
| Cloud SQL | **CPU / memory** | Right-sizing + saturation. |
| Cloud SQL | **Storage used** | Trigger before auto-grow / disk-full. |
| Cloud SQL | **Connections** | Guards against pool exhaustion. |
| Pub/Sub | **Oldest unacked message age** | Worker falling behind or failing. |
| Worker | **Error count** | Job/loop failures. |
| Pub/Sub | **Dead-letter message count** | Once DLQs exist ([pubsub-worker.md](pubsub-worker.md)). |

## 2. Suggested first alerts (Tentative)

- [ ] `api`/`web` 5xx rate above a threshold for N minutes.
- [ ] Cloud SQL CPU sustained high, or storage above ~80%.
- [ ] Pub/Sub oldest-unacked-age above a threshold (worker stuck).
- [ ] DLQ message count > 0 (when DLQs are added).
- [ ] Billing budget threshold ([cost-strategy.md](cost-strategy.md)).

## 3. Logging (Decided)

- Structured logs via the app's Pino logger flow to Cloud Logging.
- **Never log secret values** ([secrets-sops.md](secrets-sops.md)).
- Keep default retention initially; avoid costly log sinks/exports until there's a need.

## 4. Deferred

- Distributed tracing (OpenTelemetry), uptime checks from multiple regions, SLOs/error budgets, on-call paging
  integration. Add when traffic and team size justify them.

Operational use of these signals (event nights, rollback decisions) lives in [operations.md](operations.md).
