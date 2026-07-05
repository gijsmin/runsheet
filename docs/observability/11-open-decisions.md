# Open Decisions

[Decided] Retention periods are set: Loki per-env (prd 30d, dev 7d via
`retention_stream` on `deployment_environment`, global fallback 30d), Tempo 14d,
Prometheus 30d. Revisit against real ingest volume.

[Open] Initial persistent data disk size and resize threshold.

[Open] Alloy gateway ingest token rotation procedure (the token is
`RUNSHEET_OTEL_SERVER_TOKEN`, checked by nginx).

[Open] WAF and rate-limit rules for `otel.runsheet.events`.

[Open] Cloudflare-only origin firewalling for `monitoring.runsheet.events` and
`otel.runsheet.events`. Cloudflare Access protects only the UI hostname; direct
origin access is blocked only after HTTPS ingress is narrowed to Cloudflare IP
ranges.

[Open] Browser telemetry sampling defaults after dev/pre-prd validation.

[Open] Whether frontend web-vitals tracing belongs in the first browser phase or
a later phase.

[Open] Off-box uptime provider. The monitoring stack should not monitor itself
as the only availability signal.

[Decided] Dashboards and datasources are provisioned as code from git by the
`grafana-lgtm` role (8 dashboards, 3 datasources). Alert rules are not yet
provisioned.

[Open] Grafana alert provisioning after metric names are stable and
notification-channel ownership is chosen.

[Open] Postgres collector receiver enablement. PR6 keeps it disabled; a later
PR should add a dedicated `pg_monitor` user, secret placeholders, provisioning
order, and collector validation before enabling the receiver.

[Open] Future `prd2` stack shape and manual enablement steps, including the
default-disabled flag, Postgres replication validation, and failover procedure.

[Rec] Do not resolve these by guessing in implementation PRs. Record assumptions
or add follow-up docs instead.
