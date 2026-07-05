# Alerting

[Rec] PR8 defines the early production alerting strategy and thresholds for
manual Grafana alerting setup. It does not create alert-as-code, provisioned
alert rules, notification channels, secrets, or deployed alert rules.

## Scope

Grafana alerting should own in-repo technical alerts for:

- API telemetry, error rate, latency, and error-log spikes.
- Worker heartbeat, failed/dropped jobs, slow jobs, and outbox backlog.
- Valkey stream length, pending count, pending age, publish failures, and
  subscriber reconnects.
- App VM and monitoring VM disk/memory pressure.
- Monitoring-stack storage (Loki/Tempo/Prometheus volume) growth once storage
  metrics are visible.

## Manual Setup

Use [18 Alert Rules](18-alert-rules.md) as the source for manual alert setup.
Each rule includes purpose, signal/query idea, warning and critical thresholds,
first checks, and tuning notes.

Notification channel assumptions for PR8:

- No channels or secrets are committed.
- Warning alerts route to an async ops channel once selected.
- Critical alerts route to the urgent path once Slack, PagerDuty, email, or
  webhook ownership is selected.
- Alert labels should include `severity`, `deployment.environment`, and
  `service.name`.

## Alert-As-Code

[Found] Grafana can provision alert rules as code from files, alongside the
dashboards and datasources already provisioned by the `grafana-lgtm` role
(`provisioning/alerting/`). Metrics are shaped so rules can later target API
5xx, API p95, worker heartbeat missing, jobs failed/dropped, outbox backlog,
oldest queued age, disk, memory, and collector export failures.

[Rec] Do not implement alert-as-code in PR8. It needs live instance validation,
notification-channel ownership, and provisioning-file review against real
telemetry.

## Not In PR8

- No alert-as-code or provisioned alert rules.
- No notification channel secrets.
- No Postgres receiver alerts while the receiver is disabled.
- No browser telemetry alerts.
- No raw-port alerts for `3000`, `3100`, `3200`, `9090`, `4317`, or `4318`;
  keep those checks in smoke-test and runbook workflows.
- No single-error paging alerts.

## External Uptime

[Open] Off-box uptime is a future separate decision. Options may include
Cloudflare Health Checks or Better Stack. The monitoring stack must not be its
own only monitor.

## Tool Cleanup

[Rec] Uptime Kuma was planned/configured in the repo but never deployed. It is
not the target alerting system and was removed before rollout.
