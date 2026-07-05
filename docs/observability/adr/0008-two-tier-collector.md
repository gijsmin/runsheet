# ADR 0008: Two-Tier Collector

## Status

Accepted for phased implementation. Author-only in PR1; collectors are not
deployed yet.

## Context

Runsheet must not depend on the monitoring stack's availability. Apps should export locally and
let collectors handle retry, queueing, parsing, and forwarding.

## Decision

Use a two-tier collector target architecture:

```text
apps -> app VM local Alloy agent -> otel.runsheet.events -> gateway Alloy -> Loki/Tempo/Prometheus
```

Run a local Alloy agent on each app VM. Run a gateway Alloy on the monitoring
VM.

## Consequences

- Apps export to localhost.
- Local collectors ship telemetry over HTTPS 443.
- Gateway collector owns public ingestion handling.
- Collector queues and retries absorb monitoring-stack outages where possible.

## Alternatives considered

- Apps export directly to the monitoring stack: rejected because it couples app runtime to
  monitoring availability.
- One collector only on the monitoring VM: rejected because Docker log and host
  metrics need local VM access.
