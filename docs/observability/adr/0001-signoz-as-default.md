# ADR 0001: SigNoz as Default Technical Observability

## Status

Accepted for phased implementation. Author-only in PR1; not deployed yet.

## Context

Runsheet needs one reviewable in-repo technical observability direction for
logs, traces, metrics, backend errors, dashboards, and alerts.

`packages/observability` already centralizes Pino and OpenTelemetry setup for
backend services. Product analytics is separate and out of scope.

## Decision

Use SigNoz as the default in-repo technical observability system. Use
OpenTelemetry as the instrumentation layer. Keep backend observability helpers
inside `packages/observability`.

## Consequences

- Future technical dashboards and alerts target SigNoz.
- App code should not depend on SigNoz availability.
- Product analytics tools are not selected, replaced, or removed by this
  decision.
- Sentry was removed in PR2. Dozzle, Beszel, and Uptime Kuma were
  planned/configured but never deployed and are removed before rollout.

## Alternatives considered

- Keep multiple in-repo technical tools: rejected because it adds maintenance
  and unclear ownership.
- Self-host Sentry: rejected for this program.
- Product analytics tools: out of scope.
