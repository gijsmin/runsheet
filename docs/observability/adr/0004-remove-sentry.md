# ADR 0004: Remove Sentry

## Status

Accepted. Implemented in PR2.

## Context

Sentry support existed in `packages/observability`, app package dependencies,
Dockerfiles, builder code, env fields, and tests. The plan selects SigNoz plus
OpenTelemetry as the in-repo technical observability direction.

Deploy configs did not include an active Sentry DSN secret, so removal was a
code/config cleanup rather than a live monitoring migration.

## Decision

Remove Sentry in PR2. Keep redaction, request serialization, URL sanitization,
and OpenTelemetry.

## Consequences

- Backend errors move into the SigNoz/OpenTelemetry target architecture.
- Source map upload through Sentry builder plugins was removed in PR2.
- Generic sanitization and redaction helpers remain for logs/OpenTelemetry.

## Alternatives considered

- Keep Sentry beside SigNoz: rejected because it keeps two backend error systems
  in repo.
- Self-host Sentry: rejected for this program.
