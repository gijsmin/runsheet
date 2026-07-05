# ADR 0008: Two-Tier Collector

> **Updated by observability ADR 0010:** the two-tier topology below still holds,
> but the collectors are now Grafana Alloy (a local Alloy agent per app VM, an
> Alloy gateway on the monitoring VM) and the backend is Grafana LGTM
> (Loki/Tempo/Prometheus) instead of SigNoz.

## Status

Accepted for phased implementation. Author-only in PR1; collectors are not
deployed yet.

## Context

Runsheet must not depend on SigNoz availability. Apps should export locally and
let collectors handle retry, queueing, parsing, and forwarding.

## Decision

Use a two-tier collector target architecture:

```text
apps -> app VM local collector -> otel.runsheet.events -> gateway collector -> SigNoz
```

Run a local collector on each app VM. Run a gateway collector on the monitoring
VM.

## Consequences

- Apps export to localhost.
- Local collectors ship telemetry over HTTPS 443.
- Gateway collector owns public ingestion handling.
- Collector queues and retries absorb SigNoz outages where possible.

## Alternatives considered

- Apps export directly to SigNoz: rejected because it couples app runtime to
  monitoring availability.
- One collector only on the monitoring VM: rejected because Docker log and host
  metrics need local VM access.
