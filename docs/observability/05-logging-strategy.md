# Logging Strategy

[Found] `packages/observability` owns Pino setup and redaction. App code should
import `logger` from `@runsheet/observability`, not call `pino()` directly.

## Target Flow

Target flow after PR5 config and later deployment:

```text
Pino JSON stdout -> Docker logs -> local collector -> otel.runsheet.events -> gateway collector/SigNoz
```

## Decisions

- Pino JSON stdout is log content.
- Docker logs are the first transport.
- The local OTel Collector reads Docker JSON logs.
- Docker keeps the `json-file` driver with bounded `max-size` and `max-file`
  rotation. Rotated logs age out locally after the configured file count.
- The gateway collector forwards to SigNoz.
- No direct Pino-to-OTLP logging initially.
- Trace/log correlation belongs in `packages/observability`.

## Correlation

[Rec] `packages/observability` should inject trace and span identifiers into
Pino log lines when an active span exists. This lets SigNoz correlate logs and
traces after collector parsing.

## Redaction

[Rec] Do not log GraphQL variables, tokens, cookies, password hashes, raw
passwords, request bodies, raw file URLs, raw storage URLs, or secrets.
