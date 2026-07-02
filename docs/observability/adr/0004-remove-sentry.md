# ADR 0004: Remove Sentry

## Status

Accepted for PR2 implementation. Author-only in PR1; Sentry code remains today.

## Context

Sentry support exists in `packages/observability`, app package dependencies,
Dockerfiles, builder code, env fields, and tests. The plan selects SigNoz plus
OpenTelemetry as the in-repo technical observability direction.

Deploy configs do not currently include a `SENTRY_DSN` secret, so removal is a
code/config cleanup rather than a live monitoring migration.

## Decision

Remove Sentry in PR2. Keep redaction, request serialization, URL sanitization,
and OpenTelemetry.

## Consequences

- Backend errors move into the SigNoz/OpenTelemetry target architecture.
- Source map upload through Sentry builder plugins is removed in PR2.
- PR1 docs may mention Sentry only as current state or pending removal.

## Alternatives considered

- Keep Sentry beside SigNoz: rejected because it keeps two backend error systems
  in repo.
- Self-host Sentry: rejected for this program.
