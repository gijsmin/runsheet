# ADR 0006: GCP SigNoz VM and DNS

> **Superseded in part by observability ADR 0010:** Grafana LGTM (Loki, Tempo,
> Prometheus, Grafana) replaces SigNoz on this VM. The `monitoring` VM, DNS
> (`monitoring.runsheet.events` UI, `otel.runsheet.events` ingestion), static IP,
> persistent disk, and Cloudflare Access decisions below still stand; only the
> software running on the VM changed.

## Status

Accepted for phased implementation. Author-only in PR1; no resources created.

## Context

The app stack runs on AWS VMs and Cloudflare Pages. The plan uses GCP credits
for the SigNoz host during the credit phase.

SigNoz and ClickHouse need persistent storage. Local SSD is not appropriate for
reviewable, durable observability data.

## Decision

Create a future `monitoring` GCP `e2-standard-2` VM with static external IP and
persistent data disk. Manage it with Terraform/OpenTofu. Use:

- `monitoring.runsheet.events` for the SigNoz UI.
- `otel.runsheet.events` for OTLP ingestion.

## Consequences

- Cross-cloud ingestion goes from AWS app VMs to GCP monitoring over public
  HTTPS 443.
- Cloudflare Access protects the UI hostname only.
- Persistent disk, snapshots, retention, and disk alerts become required later
  PR work.

## Alternatives considered

- Put SigNoz on the app VM: rejected because it competes with app, Postgres,
  and Valkey resources.
- Use Local SSD: rejected because data loss risk is wrong for ClickHouse.
- Use `signoz.runsheet.events` or `monitor.runsheet.events`: rejected.
