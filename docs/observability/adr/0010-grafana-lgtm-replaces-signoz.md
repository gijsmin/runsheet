# ADR 0010: Grafana LGTM Replaces SigNoz

## Status

Accepted. Supersedes ADR 0001 (SigNoz as default) and, in part, ADR 0006 and
ADR 0008 (the backend is now Grafana LGTM; the Alloy agents replace the
OpenTelemetry Collector). ADRs 0002, 0003, 0004, 0005, 0007, 0009 still hold.

The SigNoz stack was author-only — committed config and docs, never deployed
(no `tofu apply`, no live ClickHouse, no telemetry to migrate) — so this is a
clean replacement of config and docs, not a live cutover.

## Context

`packages/observability` centralizes Pino and OpenTelemetry for the backend and
is fully vendor-neutral OTLP — it carries no SigNoz coupling. The observability
backend, dashboards, alerts, and the collector topology were the SigNoz-specific
parts.

We want a "custom cockpit": dashboards and datasources defined as code in git,
first-class logs/traces/metrics correlation, and configuration that is
text-file- and AI-maintainable. SigNoz worked, but its dashboards and alerts
live in a database behind its UI rather than in git, which makes them harder to
review, version, and reproduce.

## Decision

Replace SigNoz with a self-hosted **Grafana LGTM** stack:

- **Loki** for logs, **Tempo** for traces, **Prometheus** for metrics,
  **Grafana** for the UI/dashboards/datasources.
- **Grafana Alloy** as the telemetry agent, in two tiers (keeps ADR 0008's
  topology): a **local Alloy agent** on each app VM (Ansible role `alloy`,
  replacing the `otel-collector` role) that receives app OTLP, tails Docker/Pino
  logs, and scrapes host/container/Valkey metrics, exporting one OTLP stream to
  a **gateway Alloy** on the monitoring VM that fans out to Loki/Tempo/Prometheus.
- The whole monitoring stack is one **Docker Compose** project managed by the
  `grafana-lgtm` Ansible role on `run-monitoring`, behind nginx. No SigNoz
  Foundry, no ClickHouse.
- One monitoring VM ingests both dev and prd. Environments are separated by the
  `deployment.environment` label/resource attribute — **not** by separate
  Loki/Tempo tenants or Grafana orgs.
- **Dashboards and datasources are provisioned as code from git** (8 dashboards,
  3 datasources, with Tempo↔Loki `trace_id` correlation wired on the datasources).

Hostnames, the security model, and the app integration are unchanged:
`monitoring.runsheet.events` (Grafana UI, Cloudflare Access protected) and
`otel.runsheet.events` (ingestion, no Access, Bearer token at nginx); no raw
public ports; apps still export OTLP to `http://host.docker.internal:4318`.

## Consequences

- Technical dashboards and alerts target Grafana and live in git under the
  `grafana-lgtm` role; changes are reviewed as code.
- Loki index labels are kept low-cardinality (`deployment_environment`,
  `service_name`, `service_namespace`, `host_name`, `vm_role`); `trace_id`,
  `span_id`, `request_id` are structured metadata, never labels; level filtering
  uses Loki's `detected_level`.
- Retention: Loki per-env (prd 30d, dev 7d; global fallback 30d), Tempo 14d,
  Prometheus 30d. Scale path: grow the data disk first if log/trace volume is the
  constraint; resize the VM to `e2-standard-4` if the UI/querying is slow.
- The `signoz` and `otel-collector` Ansible roles, their systemd/Foundry
  machinery, and their secret examples are removed. Apps still must not depend on
  the monitoring stack being available.
- Alerting automation remains a follow-up (Grafana alerting); the metrics are
  shaped so rules can later target 5xx rate, p95 latency, missing worker
  heartbeat, failed/dropped jobs, outbox backlog, oldest queued age, disk, memory,
  and collector export failures.
- Postgres metrics stay disabled until a dedicated read-only monitor role exists;
  app DB credentials are never reused for scraping.

## Alternatives considered

- **Keep SigNoz.** Rejected: its dashboards/alerts are DB-bound (not git), which
  works against the dashboards-as-code / AI-maintainable-config goal. Since the
  SigNoz deployment was author-only, there was no sunk runtime cost to keep.
- **Keep the OpenTelemetry Collector on app VMs, Grafana LGTM only on the
  monitoring VM.** Rejected: it leaves two collector config languages in the repo
  and diverges from a coherent Grafana-native agent story. Alloy on both tiers is
  one config language; the existing Pino/OTTL parsing ported over.
- **Grafana Cloud / Mimir / multi-tenant Loki-Tempo / per-env Grafana orgs.**
  Rejected as over-engineering for the current scale: one VM, local disk, strict
  retention, a single Grafana org, and label-based dev/prd separation are enough.
- **PostHog / Dozzle / Beszel / Uptime Kuma.** Out of scope here; product
  analytics deferred (PostHog), and Dozzle/Beszel/Uptime Kuma remain not-deployed
  (ADRs 0005, 0009).
