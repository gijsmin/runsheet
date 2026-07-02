# ADR 0005: Remove Uptime Kuma

## Status

Accepted for later cleanup. Author-only in PR1; repo config remains today.

## Context

Uptime Kuma was planned/configured in the repo but never deployed. It is not the
target in-repo technical observability stack.

External off-box uptime is still needed, but it is a future separate decision.
SigNoz must not be its own only availability monitor.

## Decision

Remove Uptime Kuma repo config before rollout in the cleanup PR. Do not perform
live shutdown or migration steps because there is no deployed Uptime Kuma
service to shut down.

## Consequences

- `uptime.runsheet.events` and `status.runsheet.events` are rejected active
  target domains.
- Uptime/status Cloudflare records and Access apps are removed in the later
  cleanup PR.
- Off-box uptime remains open.

## Alternatives considered

- Keep Uptime Kuma temporarily: rejected because it was never deployed and is
  not part of the target stack.
- Replace it in PR1: rejected because PR1 is docs and ADRs only.
