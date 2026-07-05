# Dashboards

[Found] Dashboards and datasources are provisioned as code from git by the
`monitoring` Ansible role, from
`infra/ansible/roles/monitoring/files/grafana/{provisioning,dashboards}/`.
Eight dashboards ship: Runsheet Overview, API GraphQL Performance, Worker Queue
Health, Logs Explorer, Trace/Logs Correlation, VM & Container Health, Valkey
Streams, and Collector Health. Three datasources ship: Prometheus (default),
Loki, and Tempo. Edit the JSON in git, then reprovision — do not hand-edit
dashboards in the Grafana UI as the source of truth.

## Navigation, home dashboard & folders

- **Home dashboard.** Grafana opens on **Runsheet Overview**. This is set with
  `GF_DASHBOARDS_DEFAULT_HOME_DASHBOARD_PATH` on the Grafana container (points at
  the mounted `00-runsheet-overview.json`) — a boot-time config default, no API
  mutation.
- **Root folder.** Dashboards provision into the **General (root)** list, not a
  `Runsheet` subfolder — the provider's `folder` is empty. Dashboard UIDs
  (`runsheet-*`) are stable, so `/d/<uid>` URLs don't change when the folder does.
- **Sidebar is not customisable.** Grafana OSS's left sidebar/nav is *not* a
  provisioned or config-driven surface — do not try to script it. Cross-dashboard
  navigation is instead done with **dashboard links**: every dashboard carries a
  "Runsheet dashboards" dropdown (a link that lists everything tagged `runsheet`)
  plus "Explore → Logs / Traces" links. Operators can also **star** dashboards in
  the UI for their own quick-nav (per-user, not provisioned).

## Filters

Use these variables/filters first:

- `service_namespace = runsheet`
- `deployment_environment = dev|prd`
- `service_name = api|worker|valkey|collector|host`

(These are Prometheus/Loki label names; the OTLP resource attributes are
`service.namespace` etc.) Do not create dashboards with environment-specific
service names.

## API Panels

For `service_name=api` (traces in Tempo, metrics in Prometheus):

- Request rate.
- Error rate.
- Latency p95 and p99.
- Traces by route and status when route/status attributes are available.

## Worker Panels

Use these PR6 metrics (Prometheus names) for `service_name=worker`:

- `runsheet_worker_jobs_processed_total`
- `runsheet_worker_jobs_failed_total`
- `runsheet_worker_jobs_dropped_total`
- `runsheet_worker_job_duration_milliseconds` (`_bucket`/`_count`/`_sum`)
- `runsheet_worker_heartbeat`
- `runsheet_worker_outbox_backlog`
- `runsheet_worker_outbox_oldest_queued_age_milliseconds`

Suggested labels:

- `topic`
- `stream`
- `outbox_type`
- `reason` only for dropped-job reason.

Avoid high-cardinality labels such as message IDs, attendee IDs, email
addresses, names, or user-entered text.

## Valkey Panels

Use these PR6 metrics:

- `runsheet_valkey_stream_length`
- `runsheet_valkey_stream_pending`
- `runsheet_valkey_stream_oldest_pending_age_milliseconds`
- `runsheet_valkey_pubsub_publish_failures_total`
- `runsheet_valkey_pubsub_subscriber_reconnects_total`

Group stream panels by `stream`. Keep topic grouping only where it helps
operator triage.

## Infra Panels

Use the Alloy agent's host/container metrics for:

- Host CPU, memory, disk, and load (node_exporter).
- Container CPU and memory (cadvisor).
- Container restarts or missing container signals when available.
- Alloy export failures or dropped telemetry when available.

Postgres metrics remain disabled until a dedicated read-only monitor user is
created safely.

## Logs Panels

Create Loki log views for:

- Error logs by `service_name`.
- Warnings by `service_name` (filter on `detected_level`).
- Logs with `trace_id` and `span_id` present.

`trace_id`/`span_id`/`request_id` are Loki structured metadata (never index
labels), emitted by `@runsheet/observability`. Level filtering uses Loki's
`detected_level` (structured metadata derived from OTLP severity).

## Correlation

Trace↔log correlation is configured on the datasources: Tempo→Loki via
`tracesToLogsV2` on `trace_id`, and Loki→Tempo via a derived field on the
`trace_id` structured metadata. The Trace/Logs Correlation dashboard exercises
both directions.
