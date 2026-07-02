# ADR 0007: Frontend OTel and PII

## Status

Accepted for late-phase implementation. Author-only in PR1; no browser
telemetry is added.

## Context

Frontend telemetry can help diagnose dashboard and external runtime failures,
but browser telemetry has high PII and volume risk. External briefing URLs also
contain `/b/<key>` access keys that must not be shipped.

## Decision

Add frontend OTel only in a late PR, dev/pre-prd first. Use a browser-safe
`@runsheet/observability/browser` entrypoint or repo-correct equivalent.

Rules:

- No session replay.
- No PII.
- No request or response bodies.
- Scrub `/b/<key>`.
- Strip query strings unless explicitly allowlisted.
- Do not import Node observability code into browser bundles.

## Consequences

- Browser telemetry is sampled and gated before production.
- Product analytics remains out of scope.
- `rum.runsheet.events` and `o.runsheet.events` are not created.

## Alternatives considered

- Session replay: rejected.
- Production-first browser telemetry: rejected.
- Use product analytics for technical telemetry: rejected as out of scope.
