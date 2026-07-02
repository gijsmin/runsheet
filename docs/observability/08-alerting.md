# Alerting

[Rec] Alerts are PR10 work, after metric names and dashboards are stable.

## Target Scope

SigNoz should own in-repo technical alerts for:

- API error rate and latency.
- Worker failures, backlog, and stale jobs.
- Postgres health and disk pressure.
- Valkey health, stream lag, and reconnects.
- Host/container CPU, memory, disk, and restarts.
- Collector dropped data or export failures.
- SigNoz/ClickHouse disk and retention pressure.

## Not PR1

PR1 does not create alerts, notification channels, dashboards, or SigNoz API
sync scripts.

## External Uptime

[Open] Off-box uptime is a future separate decision. Options may include
Cloudflare Health Checks or Better Stack. SigNoz must not be its own only
monitor.

## Tool Cleanup

[Rec] Uptime Kuma was planned/configured in the repo but never deployed. It is
not the target alerting system and is removed before rollout in a later PR.
