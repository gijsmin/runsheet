# ADR 0002: Docker Logs over Direct Pino OTLP

## Status

Accepted.

## Context

Runsheet already writes structured Pino JSON logs to stdout. Containers already
produce Docker JSON logs.

Direct Pino-to-OTLP logging would add another app-side transport path before the
Alloy pipeline is proven.

## Decision

Use this target log flow first:

```text
Pino JSON stdout -> Docker logs -> local Alloy agent -> otel.runsheet.events -> gateway Alloy -> Loki
```

Do not add direct Pino-to-OTLP logging initially.

## Consequences

- Pino remains the log content layer.
- Docker logs remain the first transport.
- Alloy config owns shipping.
- Trace/log correlation belongs in `packages/observability`.

## Alternatives considered

- Direct Pino-to-OTLP: rejected initially because Docker logs plus the Alloy agent
  are simpler and avoid app runtime coupling.
