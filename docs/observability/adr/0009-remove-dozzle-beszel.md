# ADR 0009: Remove Dozzle and Beszel

## Status

Accepted for later cleanup. Author-only in PR1; repo config remains today.

## Context

Dozzle and Beszel were planned/configured in the repo but never deployed. SigNoz
is the selected in-repo technical observability system for logs, traces,
metrics, backend errors, dashboards, and alerts.

The collector may still need `docker-socket-proxy` for read-only Docker API
access.

## Decision

Remove Dozzle and Beszel repo config before rollout in the cleanup PR. Do not
perform live shutdown or migration steps because there are no deployed Dozzle or
Beszel services to shut down.

Keep `docker-socket-proxy` if the local collector needs it for container stats
or log discovery.

## Consequences

- `logs.runsheet.events` and `monitor.runsheet.events` are not target
  observability domains.
- Docker logs move through the collector target pipeline, not Dozzle.
- Host/container metrics move through collector/SigNoz target pipelines, not
  Beszel.

## Alternatives considered

- Keep Dozzle as live log viewer: rejected because it was never deployed and is
  not part of the target stack.
- Keep Beszel as host monitoring: rejected for the same reason.
- Remove `docker-socket-proxy`: rejected unless collector design proves it is
  unnecessary.
