# Collector Pipelines

[Assumption] This page describes target architecture. It is not implemented in
PR1.

## Topology

```text
apps -> localhost local collector -> otel.runsheet.events -> gateway collector -> SigNoz
```

## Local Collector

[Rec] Each app VM runs a local collector. Apps export to localhost so Runsheet
does not depend directly on the monitoring VM or public network.

Target local collector inputs:

- OTLP HTTP on localhost.
- Docker JSON logs.
- Host metrics.
- Container metrics through `docker-socket-proxy`.
- Postgres metrics.
- Valkey metrics.

Target local collector outputs:

- OTLP HTTP over HTTPS 443 to `otel.runsheet.events`.

## Gateway Collector

[Rec] The monitoring VM runs a gateway collector. It receives traffic from
local collectors and future browser-safe telemetry, then forwards to SigNoz.

Target gateway responsibilities:

- Token validation for server collectors.
- CORS policy for browser-safe ingestion when enabled.
- WAF and rate-limit compatibility through Cloudflare.
- PII scrubbing and sampling for browser telemetry.
- Bounded queue and retry behavior.

## Ports

[Rec] Public internet sees only HTTPS 443. Raw public `8080`, `4317`, and
`4318` are not allowed. Internal localhost/container use of collector ports is
allowed when not publicly exposed.
