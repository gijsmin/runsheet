# ADR 0006: GCP Monitoring VM and DNS

## Status

Accepted.

## Context

The app stack runs on GCP VMs and Cloudflare Pages. The monitoring VM uses GCP
in the same `ado-prd` project.

The Grafana LGTM stack (Loki, Tempo, Prometheus) needs persistent storage. Local
SSD is not appropriate for durable observability data.

## Decision

Create a `monitoring` GCP `e2-standard-2` VM (`run-monitoring`) with a static
external IP and a persistent data disk, managed with Terraform/OpenTofu. Use:

- `monitoring.runsheet.events` for the Grafana UI.
- `otel.runsheet.events` for OTLP ingestion.

## Consequences

- App VMs export to the monitoring VM over the private VPC (`:4319`), with public
  HTTPS 443 as the fallback path.
- Cloudflare Access protects the UI hostname only.
- Persistent disk, snapshots, retention, and disk alerts are required operational
  follow-ups.

## Alternatives considered

- Put the monitoring stack on an app VM: rejected because it competes with app,
  Postgres, and Valkey resources.
- Use Local SSD: rejected because the data-loss risk is wrong for durable
  observability data.
- Use `monitor.runsheet.events` for the UI: rejected in favour of
  `monitoring.runsheet.events`.
