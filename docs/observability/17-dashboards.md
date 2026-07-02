# Dashboards

[Rec] PR7 documents manual dashboard setup only. Do not add dashboard JSON or a
SigNoz Terraform provider stack until the deployed SigNoz version and exported
dashboard schema are verified.

## Filters

Use these filters first:

- `service.namespace = runsheet`
- `deployment.environment = dev|prd`
- `service.name = api|worker|postgres|valkey|collector|host`

Do not create dashboards with environment-specific service names.

## API Panels

Use SigNoz APM views for `service.name=api`:

- Request rate.
- Error rate.
- Latency p95 and p99.
- Traces by route and status when route/status attributes are available.

## Worker Panels

Use these PR6 metrics for `service.name=worker`:

- `runsheet.worker.jobs.processed`
- `runsheet.worker.jobs.failed`
- `runsheet.worker.jobs.dropped`
- `runsheet.worker.job.duration`
- `runsheet.worker.heartbeat`
- `runsheet.worker.outbox.backlog`
- `runsheet.worker.outbox.oldest_queued_age`

Suggested labels:

- `topic`
- `stream`
- `outbox.type`
- `reason` only for dropped-job reason.

Avoid high-cardinality labels such as message IDs, attendee IDs, email
addresses, names, or user-entered text.

## Valkey Panels

Use these PR6 metrics:

- `runsheet.valkey.stream.length`
- `runsheet.valkey.stream.pending`
- `runsheet.valkey.stream.oldest_pending_age`
- `runsheet.valkey.pubsub.publish_failures`
- `runsheet.valkey.pubsub.subscriber_reconnects`

Group stream panels by `stream`. Keep topic grouping only where it helps
operator triage.

## Infra Panels

Use collector host/container metrics for:

- Host CPU, memory, disk, and load.
- Container CPU and memory.
- Container restarts or missing container signals when available.
- Collector export failures or dropped telemetry when available.

Postgres receiver metrics remain disabled until a dedicated monitor user is
created safely.

## Logs Panels

Create log views for:

- Error logs by `service.name`.
- Warnings by `service.name`.
- Logs with `trace_id` and `span_id` present.

Trace/log correlation should use the `trace_id` and `span_id` fields emitted
by `@runsheet/observability`.

## Open

[Open] Dashboard import/export automation is deferred until the deployed
SigNoz version is available and an exported dashboard can be reviewed.
