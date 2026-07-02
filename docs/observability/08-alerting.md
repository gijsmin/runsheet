# Alerting

[Rec] PR8 defines the early production alerting strategy and thresholds for
manual SigNoz setup. It does not create alert-as-code, Terraform provider
config, API tokens, notification channels, secrets, or deployed alert rules.

## Scope

SigNoz should own in-repo technical alerts for:

- API telemetry, error rate, latency, and error-log spikes.
- Worker heartbeat, failed/dropped jobs, slow jobs, and outbox backlog.
- Valkey stream length, pending count, pending age, publish failures, and
  subscriber reconnects.
- App VM and monitoring VM disk/memory pressure.
- SigNoz/ClickHouse disk growth once storage metrics are visible.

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

[Found] SigNoz Terraform/provider support exists for the pinned SigNoz version
range. Runsheet currently pins `signoz/signoz:v0.131.1`, and the SigNoz
Terraform provider docs list self-hosted Community Edition `v0.85.0` or later.

[Rec] Do not implement alert-as-code in PR8. It needs live instance validation,
API token handling, endpoint configuration, and Terraform/OpenTofu state
ownership decisions.

## Not In PR8

- No alert-as-code or Terraform provider config.
- No notification channel secrets.
- No Postgres receiver alerts while the receiver is disabled.
- No browser telemetry alerts.
- No raw-port SigNoz alerts for `8080`, `4317`, or `4318`; keep those checks in
  smoke-test and runbook workflows.
- No single-error paging alerts.

## External Uptime

[Open] Off-box uptime is a future separate decision. Options may include
Cloudflare Health Checks or Better Stack. SigNoz must not be its own only
monitor.

## Tool Cleanup

[Rec] Uptime Kuma was planned/configured in the repo but never deployed. It is
not the target alerting system and was removed before rollout.
