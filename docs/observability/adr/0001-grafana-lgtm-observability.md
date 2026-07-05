# ADR 0001: Grafana LGTM as the Technical Observability Stack

## Status

Accepted.

## Context

Runsheet needs one reviewable in-repo technical observability stack for logs,
traces, metrics, backend errors, dashboards, and alerts. `packages/observability`
centralizes Pino and OpenTelemetry for the backend and is vendor-neutral OTLP.
Product analytics is separate and out of scope.

We want dashboards and datasources defined as code in git, first-class
logs/traces/metrics correlation, and configuration that is text-file- and
AI-maintainable.

## Decision

Use a self-hosted **Grafana LGTM** stack:

- **Loki** stores logs.
- **Tempo** stores traces.
- **Prometheus** stores metrics.
- **Grafana** provides dashboards, Explore, and alerting.
- **Alloy** collects and forwards telemetry, in two tiers: a local Alloy agent on
  each app VM (receives app OTLP, tails Docker/Pino logs, scrapes
  host/container/Valkey metrics) exports one OTLP stream to a gateway Alloy on the
  monitoring VM that fans out to Loki/Tempo/Prometheus.

OpenTelemetry is the instrumentation layer; helpers stay in
`packages/observability`. The stack is one Docker Compose project managed by the
`grafana-lgtm` Ansible role on `run-monitoring`, behind nginx. Dashboards and
datasources are provisioned as code from git. One monitoring VM ingests dev and
prd; environments are separated by the `deployment.environment` label / resource
attribute, not by separate Loki/Tempo tenants or Grafana orgs.

## Consequences

- Technical dashboards and alerts target Grafana and live in git; changes are
  reviewed as code.
- App code must not depend on the monitoring stack being available; telemetry
  export is best-effort and buffered by the local Alloy agents.
- Product analytics tools are not selected, replaced, or removed by this decision.

## Alternatives considered

- **Grafana Cloud / Mimir / multi-tenant Loki-Tempo / per-env Grafana orgs:**
  rejected as over-engineering for the current scale — one VM, local disk, strict
  retention, a single Grafana org, and label-based dev/prd separation suffice.
- **Keep multiple in-repo technical observability tools:** rejected because it adds
  maintenance overhead and unclear ownership.
