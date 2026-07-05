# ADR 0008: Two-Tier Alloy

## Status

Accepted.

## Context

Runsheet must not depend on the monitoring stack's availability. Apps should export locally and
let Alloy handle retry, queueing, parsing, and forwarding.

## Decision

Use a two-tier Alloy target architecture:

```text
apps -> app VM local Alloy agent -> otel.runsheet.events -> gateway Alloy -> Loki/Tempo/Prometheus
```

Run a local Alloy agent on each app VM. Run a gateway Alloy on the monitoring
VM.

## Consequences

- Apps export to localhost.
- Local Alloy agents ship telemetry over HTTPS 443.
- Gateway Alloy owns public ingestion handling.
- Alloy queues and retries absorb monitoring-stack outages where possible.

## Alternatives considered

- Apps export directly to the monitoring stack: rejected because it couples app runtime to
  monitoring availability.
- One Alloy instance only on the monitoring VM: rejected because Docker log and host
  metrics need local VM access.
