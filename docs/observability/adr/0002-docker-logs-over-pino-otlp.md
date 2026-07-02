# ADR 0002: Docker Logs over Direct Pino OTLP

## Status

Accepted for phased implementation. Author-only in PR1; target pipeline is not
deployed yet.

## Context

Runsheet already writes structured Pino JSON logs to stdout. Containers already
produce Docker JSON logs.

Direct Pino-to-OTLP logging would add another app-side transport path before the
collector pipeline is proven.

## Decision

Use this target log flow first:

```text
Pino JSON stdout -> Docker logs -> local collector -> otel.runsheet.events -> gateway collector/SigNoz
```

Do not add direct Pino-to-OTLP logging initially.

## Consequences

- Pino remains the log content layer.
- Docker logs remain the first transport.
- Collector config owns shipping.
- Trace/log correlation belongs in `packages/observability`.

## Alternatives considered

- Direct Pino-to-OTLP: rejected initially because Docker logs plus collector are
  simpler and avoid app runtime coupling.
- Keep Dozzle as live-log UI: rejected for target stack. It was
  planned/configured in the repo but never deployed.
