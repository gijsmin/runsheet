# Cost and Retention

[Rec] Start with a GCP `e2-standard-2` VM during the credit phase. Use a
persistent data disk so the Grafana LGTM data (Loki/Tempo/Prometheus on Docker
named volumes) is not tied to boot disk or local ephemeral storage.

## Cost Controls

- Keep one monitoring VM.
- Keep one Alloy gateway on the monitoring VM.
- Keep one local Alloy agent per app VM.
- Prefer bounded queues and memory limits.
- Sample browser telemetry before any production rollout.
- Add retention before alerts depend on long history.

## Retention

[Decided] Retention values: Loki per-env (prd 30d, dev 7d via `retention_stream`
on `deployment_environment`, global fallback 30d), Tempo 14d, Prometheus 30d.

Minimum target:

- Retain enough logs, traces, and metrics for incident triage.
- Alert before disk saturation.
- Prefer reducing retention or sampling before scaling VM class.

## Resize Path

[Rec] Resize `monitoring` from `e2-standard-2` to a larger `e2-standard-*` shape
through Terraform/OpenTofu if measured load requires it. Downtime is acceptable
during the credit phase.
