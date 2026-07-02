# ADR 0003: One Ingestion Domain

## Status

Accepted for phased implementation. Author-only in PR1; DNS is not created yet.

## Context

Runsheet needs one public HTTPS ingestion hostname for local collectors and
future browser-safe telemetry. Cloudflare Access cannot protect the ingestion
hostname because machine-to-machine and browser telemetry must post to it.

## Decision

Use `otel.runsheet.events` as the only selected ingestion hostname.

Use `monitoring.runsheet.events` for the SigNoz UI. Protect only
`monitoring.runsheet.events` with Cloudflare Access. Never protect
`otel.runsheet.events` with Cloudflare Access.

Reject these hostnames as active targets:

- `rum.runsheet.events`
- `signoz.runsheet.events`
- `monitor.runsheet.events`
- `uptime.runsheet.events`
- `status.runsheet.events`
- `o.runsheet.events`

## Consequences

- Ingestion has one stable public endpoint.
- WAF, rate limiting, CORS, and token validation must protect ingestion instead
  of Cloudflare Access.
- Raw public `8080`, `4317`, and `4318` remain forbidden.

## Alternatives considered

- `rum.runsheet.events`: rejected because frontend telemetry does not need a
  separate RUM hostname.
- `o.runsheet.events`: rejected because the short name is less clear than
  `otel.runsheet.events`.
- `signoz.runsheet.events` and `monitor.runsheet.events`: rejected because
  SigNoz UI uses `monitoring.runsheet.events`.
