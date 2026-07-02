# Privacy and PII

[Rec] Telemetry must not include PII, secrets, bodies, GraphQL variables,
cookies, tokens, hashes, raw URLs, storage keys, briefing access keys, or
session replay.

## Backend

- Keep redaction centralized in `packages/observability`.
- Use safe attribute helpers for spans and metrics.
- Prefer IDs only when needed for operator diagnosis.
- Do not attach payloads to Valkey spans or metrics.
- Do not log GraphQL variables.

## Frontend

Frontend telemetry is late-phase work and must start in dev or pre-prd first.

Rules:

- No session replay.
- No request or response bodies.
- No cookies or tokens.
- Scrub `/b/<key>`.
- Strip query strings unless explicitly allowlisted.
- Use route templates where possible.
- Browser code must not import Node observability code.

## Product Analytics

[Rec] Product analytics is out of scope. These docs do not select, replace, or
remove PostHog, GA, or any analytics product.
