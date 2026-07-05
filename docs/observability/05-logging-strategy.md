# Logging Strategy

[Found] `packages/observability` owns Pino setup and redaction. App code should
import `logger` from `@runsheet/observability`, not call `pino()` directly.

## Target Flow

Target flow after PR5 config and later deployment:

```text
Pino JSON stdout -> Docker logs -> local Alloy agent -> otel.runsheet.events -> Alloy gateway -> Loki
```

## Decisions

- Pino JSON stdout is log content.
- Docker logs are the first transport.
- The local Alloy agent reads Docker JSON logs (via the docker-socket-proxy).
- Docker keeps the `json-file` driver with bounded `max-size` and `max-file`
  rotation. Rotated logs age out locally after the configured file count.
- The Alloy gateway forwards logs to Loki.
- No direct Pino-to-OTLP logging initially.
- Trace/log correlation belongs in `packages/observability`.

## Correlation

[Rec] `packages/observability` should inject trace and span identifiers into
Pino log lines when an active span exists. This lets Grafana correlate logs and
traces: `trace_id`/`span_id`/`request_id` land as Loki structured metadata (not
index labels), and a Loki-to-Tempo derived field on `trace_id` links each log
line to its trace.

## Redaction

[Rec] Do not log GraphQL variables, tokens, cookies, password hashes, raw
passwords, request bodies, raw file URLs, raw storage URLs, or secrets.
