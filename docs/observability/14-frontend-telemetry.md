# Frontend Telemetry

[Rec] Frontend telemetry is a late phase. Start in dev or pre-prd before any
production rollout.

## Boundary

Use a browser-safe `@runsheet/observability/browser` entrypoint or the
repo-correct equivalent selected in a future frontend telemetry PR after
backend observability is deployed and smoke-tested.

Rules:

- Browser bundle must not include Node SDK setup.
- Browser bundle must not include Pino.
- Browser bundle must not import server redaction code that depends on Node.
- No session replay.
- No PII.
- Scrub `/b/<key>`.
- Strip query strings unless explicitly allowlisted.
- Do not capture request or response bodies.

## Domains

[Rec] Browser telemetry, if enabled, exports to `otel.runsheet.events`.

[Rec] Do not create `rum.runsheet.events` or `o.runsheet.events`.

## Product Analytics

[Rec] Frontend technical telemetry is not product analytics. Do not use this
work to select, replace, or remove PostHog, GA, or any product analytics tool.
