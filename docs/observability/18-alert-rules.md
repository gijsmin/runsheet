# Alert Rules

[Rec] PR8 defines manual SigNoz alert setup for early production. It does not
add alert-as-code, Terraform provider config, API tokens, notification secrets,
or deploy-time automation.

## Setup Model

- Use warning and critical severities only.
- Add labels: `severity`, `deployment.environment`, and `service.name`.
- Warning notifications should go to an async ops channel.
- Critical notifications should go to the urgent route once Slack, PagerDuty,
  email, or webhook ownership is selected.
- Do not alert on every single app error.
- Do not add browser telemetry alerts yet.
- Do not add Postgres receiver alerts until the receiver is enabled.
- Keep raw public `8080`, `4317`, and `4318` checks in smoke-test/runbook
  workflows, not SigNoz alerts.

## Alert-As-Code Decision

[Found] SigNoz Terraform/provider support exists for the pinned SigNoz version
range. Runsheet currently pins `signoz/signoz:v0.131.1`, and the SigNoz
Terraform provider docs list self-hosted Community Edition `v0.85.0` or later.

[Rec] Do not implement alert-as-code in PR8. It needs live instance validation,
API token handling, endpoint configuration, and Terraform/OpenTofu state
ownership decisions.

## Availability And Ingestion

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| API telemetry missing | Detect broken app-to-SigNoz path for the API. | No traces/logs/metrics for `service.name=api`. | No data for 15m. | No data for 30m. | Run `infra/scripts/observability-smoke-test <env>`; check API health; check local collector; check gateway collector. | May be noisy until traffic baseline exists; enable after normal API telemetry is observed. |
| Worker heartbeat missing | Detect stopped worker or broken worker metrics path. | `runsheet.worker.heartbeat` missing for `service.name=worker`. | No data for 5m. | No data for 10m. | Run smoke test; check worker container; check local collector; check worker logs. | Heartbeat is expected to be steady; tune only if collector outages create duplicates. |
| Local collector unavailable | Detect app VM collector loss when visible. | Collector self/host/container metric missing for `service.name=collector`. | No data for 10m. | No data for 20m. | Run smoke test; check `runsheet-otel-collector`; check local collector logs. | Add only if collector self/container metrics are visible in SigNoz. |
| Gateway ingestion failures | Detect monitoring VM gateway failures when visible. | Gateway collector export/refused/dropped telemetry signal. | Any sustained failures for 10m. | Sustained failures for 20m. | Check `otel.runsheet.events`; check nginx auth; check gateway collector logs; check SigNoz ingest. | Add only after gateway collector failure metrics are confirmed. |

## API Health

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| API 5xx rate high | Detect user-facing API failure bursts. | 5xx count / request count for `service.name=api`. | `>2%` and `>5` errors over 10m. | `>5%` and `>20` errors over 10m. | Check API health; inspect error logs by `trace_id`; check recent deploy; check database/Valkey reachability. | Require both ratio and count to avoid low-traffic noise. |
| API p95 latency high | Detect sustained slow API responses. | p95 request/span duration for `service.name=api`. | `>1.5s` over 10m. | `>3s` over 10m. | Check slow traces; check DB/Valkey latency; check host CPU/memory; check recent deploy. | Tune after baseline; avoid alerting on single long requests. |
| API error logs spike | Detect unexpected application error bursts. | Log count where `service.name=api` and severity is error/fatal. | `>10` over 10m. | `>50` over 10m. | Inspect grouped error logs; follow `trace_id`; check deploy and dependency health. | Do not create one-alert-per-error rules. |

## Worker Health

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| Worker jobs failed | Detect failed stream/outbox work. | `runsheet.worker.jobs.failed` rate/count. | `>5` over 15m. | `>20` over 15m. | Check worker logs; inspect failed span names; check provider errors; check Valkey. | Group by `topic` and `outbox.type`; avoid job/message IDs. |
| Worker jobs dropped | Detect missing handlers or intentionally dropped jobs. | `runsheet.worker.jobs.dropped` count. | `>0` over 15m. | `>5` over 15m. | Check `reason`; check deploy; check stream topics; confirm no unknown producer. | This should be rare; keep warning sensitive. |
| Worker job duration high | Detect slow handlers before backlog grows. | p95 `runsheet.worker.job.duration`. | `>30s` over 15m. | `>120s` over 15m. | Check slow spans; check email/Stripe latency; check DB/Valkey. | Tune by handler after baseline if one topic is naturally slower. |
| Outbox backlog high | Detect durable email/billing work building up. | `runsheet.worker.outbox.backlog` grouped by `outbox.type`. | `>50` for 15m. | `>200` for 15m. | Check worker health; check failed jobs; check provider health; check outbox logs. | Tune separately for email and billing if real volume differs. |
| Oldest queued outbox age high | Detect stuck work even with low count. | `runsheet.worker.outbox.oldest_queued_age`. | `>10m`. | `>30m`. | Check oldest outbox type; check worker logs; check provider/API errors. | This is more actionable than raw backlog during low volume. |

## Valkey And Streams

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| Stream length high | Detect untrimmed or undrained streams. | `runsheet.valkey.stream.length` grouped by `stream`. | `>1000` for 15m. | `>5000` for 15m. | Check worker consumer; check stream pending; check Valkey availability. | Tune after normal stream length is known. |
| Consumer pending high | Detect messages claimed but not acknowledged. | `runsheet.valkey.stream.pending` grouped by `stream`. | `>100` for 15m. | `>500` for 15m. | Check worker logs; check handler failures; check reclaim behavior. | Pair with oldest pending age to avoid count-only noise. |
| Oldest pending age high | Detect stuck claimed work. | `runsheet.valkey.stream.oldest_pending_age`. | `>10m`. | `>30m`. | Check failed jobs; check worker restarts; inspect stream group state. | More important than total stream length for stuck consumers. |
| Publish failures | Detect producer-to-Valkey publish failures. | `runsheet.valkey.pubsub.publish_failures`. | `>0` over 15m. | `>5` over 15m. | Check API logs; check Valkey health; check network to Valkey. | Keep sensitive; durable outbox may mask user impact. |
| Subscriber reconnects spike | Detect unstable worker stream/pubsub connection. | `runsheet.valkey.pubsub.subscriber_reconnects`. | `>3` over 15m. | `>10` over 15m. | Check Valkey container; check app VM network; check worker logs. | Occasional reconnects may happen during deploys. |

## Infrastructure

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| App VM disk high | Prevent app VM disk exhaustion. | Host filesystem usage where `host.name=dev|prd1`. | `>75%`. | `>85%`. | Check Docker logs/images; check backups; check `/srv/runsheet`. | Alert only on durable filesystems, not tmpfs. |
| Monitoring VM disk high | Prevent SigNoz/ClickHouse data loss. | Host filesystem usage where `host.name=monitoring`. | `>75%`. | `>85%`. | Check ClickHouse retention; check data disk; snapshot before destructive cleanup. | Tune with retention after real ingest volume. |
| Host memory high | Detect sustained memory pressure. | Host memory utilization by `host.name`. | `>85%` for 15m. | `>95%` for 10m. | Check container memory; check collector/SigNoz; check recent deploy. | Do not alert on short spikes. |
| Container restarts | Detect crash loops when restart metric is visible. | Container restart count by container/service. | `>1` over 15m. | `>3` over 15m. | Check container logs; check deploy; check healthcheck failures. | Add only if restart metric is visible. |
| SigNoz/ClickHouse disk growth | Detect retention pressure before disk critical. | Monitoring disk growth rate or ClickHouse storage metric. | Sustained unusual growth over 24h. | Growth projects disk full before next review window. | Check ingestion spike; check retention; check noisy service/log source. | Add after storage metrics and normal ingest baseline are known. |

## Security And Edge

- Use the smoke test and runbook to verify raw public `8080`, `4317`, and
  `4318` are not exposed.
- `otel.runsheet.events` should return an unauthenticated OTLP rejection, not a
  Cloudflare Access challenge.
- Do not add browser telemetry alerts until browser telemetry is intentionally
  enabled in a later phase.

## Tuning

[Rec] Review thresholds after 1-2 weeks of real telemetry. Raise thresholds
that page without action. Lower thresholds only when the first checks are clear
and the alert catches real operator work.
