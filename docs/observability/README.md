# Observability

This directory documents Runsheet's technical observability stack:
**Grafana LGTM** (Loki, Tempo, Prometheus, Grafana) with **Grafana Alloy** as the
telemetry agent. It replaced the earlier SigNoz design — see
[ADR 0010](adr/0010-grafana-lgtm-replaces-signoz.md).

Grafana LGTM is the only in-repo technical observability system for logs, traces,
metrics, backend errors, dashboards, and alerts. Product analytics is out of
scope.

Dashboards and datasources are provisioned as code from git (in the
`grafana-lgtm` Ansible role). The stack is deployed by an operator via
`task infra:monitoring:provision`; these docs describe the target design and are
not themselves a deploy step.

## Docs

- [01 Current State](01-current-state.md)
- [02 Target Architecture](02-target-architecture.md)
- [03 Grafana LGTM Deployment](03-grafana-lgtm-deployment.md)
- [04 Data Sources](04-data-sources.md)
- [05 Logging Strategy](05-logging-strategy.md)
- [06 OpenTelemetry](06-opentelemetry.md)
- [07 Valkey Streams and Pub/Sub](07-valkey-streams-pubsub.md)
- [08 Alerting](08-alerting.md)
- [09 Privacy and PII](09-privacy-pii.md)
- [10 Rollout Plan](10-rollout-plan.md)
- [11 Open Decisions](11-open-decisions.md)
- [12 Runbooks](12-runbooks.md)
- [13 Cost and Retention](13-cost-and-retention.md)
- [14 Frontend Telemetry](14-frontend-telemetry.md)
- [15 Collector Pipelines](15-collector-pipelines.md)
- [16 Smoke Tests](16-smoke-tests.md)
- [17 Dashboards](17-dashboards.md)
- [18 Alert Rules](18-alert-rules.md)
- [19 Deployment Readiness](19-deployment-readiness.md)

## ADRs

- [0001 SigNoz as default](adr/0001-signoz-as-default.md) — superseded by 0010
- [0002 Docker logs over Pino OTLP](adr/0002-docker-logs-over-pino-otlp.md)
- [0003 One ingestion domain](adr/0003-one-ingestion-domain.md)
- [0004 Remove Sentry](adr/0004-remove-sentry.md)
- [0005 Remove Uptime Kuma](adr/0005-remove-uptime-kuma.md)
- [0006 GCP monitoring VM and DNS](adr/0006-gcp-signoz-vm-and-dns.md) — updated by 0010
- [0007 Frontend OTel PII](adr/0007-frontend-otel-pii.md)
- [0008 Two-tier collector](adr/0008-two-tier-collector.md) — updated by 0010
- [0009 Remove Dozzle and Beszel](adr/0009-remove-dozzle-beszel.md)
- [0010 Grafana LGTM replaces SigNoz](adr/0010-grafana-lgtm-replaces-signoz.md)

## Non-goals

- No `tofu apply`.
- No deploy.
- No real secrets.
- No real cloud resources.
- No product analytics, PostHog, GA, session replay, or RUM rollout in PR1.
- No dependency on the monitoring stack's availability for Runsheet runtime.
