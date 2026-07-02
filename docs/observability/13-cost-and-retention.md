# Cost and Retention

[Rec] Start with a GCP `e2-standard-2` VM during the credit phase. Use a
persistent data disk so SigNoz/ClickHouse data is not tied to boot disk or local
ephemeral storage.

## Cost Controls

- Keep one monitoring VM.
- Keep one gateway collector on the monitoring VM.
- Keep one local collector per app VM.
- Prefer bounded queues and memory limits.
- Sample browser telemetry before any production rollout.
- Add retention before alerts depend on long history.

## Retention

[Open] Exact retention values are not selected in PR1.

Minimum target:

- Retain enough logs, traces, and metrics for incident triage.
- Alert before disk saturation.
- Prefer reducing retention or sampling before scaling VM class.

## Resize Path

[Rec] Resize `monitoring` from `e2-standard-2` to a larger `e2-standard-*` shape
through Terraform/OpenTofu if measured load requires it. Downtime is acceptable
during the credit phase.
