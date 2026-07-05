# Alert Rules

[Rec] PR8 defines manual Grafana alert setup for early production. It does not
add alert-as-code, provisioned alert rules, notification secrets, or deploy-time
automation.

## Setup Model

- Use warning and critical severities only.
- Add labels: `severity`, `deployment.environment`, and `service.name`.
- Warning notifications should go to an async ops channel.
- Critical notifications should go to the urgent route once Slack, PagerDuty,
  email, or webhook ownership is selected.
- Do not alert on every single app error.
- Do not add browser telemetry alerts yet.
- Do not add Postgres alerts until Postgres metrics are enabled.
- Keep raw public `3000`, `3100`, `3200`, `9090`, `4317`, and `4318` checks in
  smoke-test/runbook workflows, not Grafana alerts.

## Alert-As-Code Decision

[Found] Grafana can provision alert rules as code from files
(`provisioning/alerting/`), alongside the dashboards and datasources the
`grafana-lgtm` role already provisions. The metrics below are shaped so rules
can target them directly once thresholds are validated.

[Rec] Do not implement alert-as-code in PR8. It needs live instance validation,
notification-channel ownership, and provisioning-file review against real
telemetry.

## Availability And Ingestion

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| API telemetry missing | Detect broken app-to-backend path for the API. | No traces/logs/metrics for `service_name=api`. | No data for 15m. | No data for 30m. | Run `infra/scripts/observability-smoke-test <env>`; check API health; check local Alloy agent; check Alloy gateway. | May be noisy until traffic baseline exists; enable after normal API telemetry is observed. |
| Worker heartbeat missing | Detect stopped worker or broken worker metrics path. | `runsheet_worker_heartbeat` missing for `service_name=worker`. | No data for 5m. | No data for 10m. | Run smoke test; check worker container; check local Alloy agent; check worker logs. | Heartbeat is expected to be steady; tune only if collector outages create duplicates. |
| Local Alloy agent unavailable | Detect app VM agent loss when visible. | Alloy self/host/container metric missing for `service_name=collector`. | No data for 10m. | No data for 20m. | Run smoke test; check `runsheet-alloy`; check local Alloy agent logs. | Add only if Alloy self/container metrics are visible in Grafana. |
| Gateway ingestion failures | Detect monitoring VM gateway failures when visible. | Alloy gateway export/refused/dropped telemetry signal. | Any sustained failures for 10m. | Sustained failures for 20m. | Check `otel.runsheet.events`; check nginx auth; check Alloy gateway logs; check Loki/Tempo/Prometheus ingest. | Add only after Alloy gateway failure metrics are confirmed. |

## API Health

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| API 5xx rate high | Detect user-facing API failure bursts. | 5xx count / request count for `service_name=api`. | `>2%` and `>5` errors over 10m. | `>5%` and `>20` errors over 10m. | Check API health; inspect error logs by `trace_id`; check recent deploy; check database/Valkey reachability. | Require both ratio and count to avoid low-traffic noise. |
| API p95 latency high | Detect sustained slow API responses. | p95 request/span duration for `service_name=api`. | `>1.5s` over 10m. | `>3s` over 10m. | Check slow traces; check DB/Valkey latency; check host CPU/memory; check recent deploy. | Tune after baseline; avoid alerting on single long requests. |
| API error logs spike | Detect unexpected application error bursts. | Loki log count where `service_name=api` and `detected_level` is error/fatal. | `>10` over 10m. | `>50` over 10m. | Inspect grouped error logs; follow `trace_id`; check deploy and dependency health. | Do not create one-alert-per-error rules. |

## Worker Health

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| Worker jobs failed | Detect failed stream/outbox work. | `runsheet_worker_jobs_failed_total` rate/count. | `>5` over 15m. | `>20` over 15m. | Check worker logs; inspect failed span names; check provider errors; check Valkey. | Group by `topic` and `outbox_type`; avoid job/message IDs. |
| Worker jobs dropped | Detect missing handlers or intentionally dropped jobs. | `runsheet_worker_jobs_dropped_total` count. | `>0` over 15m. | `>5` over 15m. | Check `reason`; check deploy; check stream topics; confirm no unknown producer. | This should be rare; keep warning sensitive. |
| Worker job duration high | Detect slow handlers before backlog grows. | p95 `runsheet_worker_job_duration_milliseconds`. | `>30s` over 15m. | `>120s` over 15m. | Check slow spans; check email/Stripe latency; check DB/Valkey. | Tune by handler after baseline if one topic is naturally slower. |
| Outbox backlog high | Detect durable email/billing work building up. | `runsheet_worker_outbox_backlog` grouped by `outbox_type`. | `>50` for 15m. | `>200` for 15m. | Check worker health; check failed jobs; check provider health; check outbox logs. | Tune separately for email and billing if real volume differs. |
| Oldest queued outbox age high | Detect stuck work even with low count. | `runsheet_worker_outbox_oldest_queued_age_milliseconds`. | `>10m`. | `>30m`. | Check oldest outbox type; check worker logs; check provider/API errors. | This is more actionable than raw backlog during low volume. |

## Valkey And Streams

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| Stream length high | Detect untrimmed or undrained streams. | `runsheet_valkey_stream_length` grouped by `stream`. | `>1000` for 15m. | `>5000` for 15m. | Check worker consumer; check stream pending; check Valkey availability. | Tune after normal stream length is known. |
| Consumer pending high | Detect messages claimed but not acknowledged. | `runsheet_valkey_stream_pending` grouped by `stream`. | `>100` for 15m. | `>500` for 15m. | Check worker logs; check handler failures; check reclaim behavior. | Pair with oldest pending age to avoid count-only noise. |
| Oldest pending age high | Detect stuck claimed work. | `runsheet_valkey_stream_oldest_pending_age_milliseconds`. | `>10m`. | `>30m`. | Check failed jobs; check worker restarts; inspect stream group state. | More important than total stream length for stuck consumers. |
| Publish failures | Detect producer-to-Valkey publish failures. | `runsheet_valkey_pubsub_publish_failures_total`. | `>0` over 15m. | `>5` over 15m. | Check API logs; check Valkey health; check network to Valkey. | Keep sensitive; durable outbox may mask user impact. |
| Subscriber reconnects spike | Detect unstable worker stream/pubsub connection. | `runsheet_valkey_pubsub_subscriber_reconnects_total`. | `>3` over 15m. | `>10` over 15m. | Check Valkey container; check app VM network; check worker logs. | Occasional reconnects may happen during deploys. |

## Infrastructure

| Alert | Purpose | Signal/query idea | Warning | Critical | First checks | Noise/tuning |
| --- | --- | --- | --- | --- | --- | --- |
| App VM disk high | Prevent app VM disk exhaustion. | Host filesystem usage where `host_name=run-dev|run-prd`. | `>75%`. | `>85%`. | Check Docker logs/images; check backups; check `/srv/runsheet`. | Alert only on durable filesystems, not tmpfs. |
| Monitoring VM disk high | Prevent Loki/Tempo/Prometheus data loss. | Host filesystem usage where `host_name=run-monitoring`. | `>75%`. | `>85%`. | Check Loki/Tempo/Prometheus retention; check data disk; snapshot before destructive cleanup. | Tune with retention after real ingest volume. |
| Host memory high | Detect sustained memory pressure. | Host memory utilization by `host.name`. | `>85%` for 15m. | `>95%` for 10m. | Check container memory; check Alloy/monitoring stack; check recent deploy. | Do not alert on short spikes. |
| Container restarts | Detect crash loops when restart metric is visible. | Container restart count by container/service. | `>1` over 15m. | `>3` over 15m. | Check container logs; check deploy; check healthcheck failures. | Add only if restart metric is visible. |
| Monitoring store disk growth | Detect retention pressure before disk critical. | Monitoring disk growth rate or Loki/Tempo/Prometheus storage metric. | Sustained unusual growth over 24h. | Growth projects disk full before next review window. | Check ingestion spike; check retention; check noisy service/log source. | Add after storage metrics and normal ingest baseline are known. |

## Security And Edge

- Use the smoke test and runbook to verify raw public `3000`, `3100`, `3200`,
  `9090`, `4317`, and `4318` are not exposed.
- `otel.runsheet.events` should return an unauthenticated OTLP rejection, not a
  Cloudflare Access challenge.
- Do not add browser telemetry alerts until browser telemetry is intentionally
  enabled in a later phase.

## Tuning

[Rec] Review thresholds after 1-2 weeks of real telemetry. Raise thresholds
that page without action. Lower thresholds only when the first checks are clear
and the alert catches real operator work.
