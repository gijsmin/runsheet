# Open Decisions

[Open] Final SigNoz retention periods for traces, logs, and metrics.

[Open] Initial persistent data disk size and resize threshold.

[Open] Gateway collector ingest token shape and rotation procedure.

[Open] WAF and rate-limit rules for `otel.runsheet.events`.

[Open] Cloudflare-only origin firewalling for `monitoring.runsheet.events` and
`otel.runsheet.events`. Cloudflare Access protects only the UI hostname; direct
origin access is blocked only after HTTPS ingress is narrowed to Cloudflare IP
ranges.

[Open] Browser telemetry sampling defaults after dev/pre-prd validation.

[Open] Whether frontend web-vitals tracing belongs in the first browser phase or
a later phase.

[Open] Off-box uptime provider. SigNoz should not monitor itself as the only
availability signal.

[Open] Exact dashboard JSON import/sync API after SigNoz deployment is proven.

[Open] Exact alert sync API after metric names are stable.

[Open] Postgres collector receiver enablement. PR6 keeps it disabled; a later
PR should add a dedicated `pg_monitor` user, secret placeholders, provisioning
order, and collector validation before enabling the receiver.

[Open] Future `prd2` stack shape and manual enablement steps, including the
default-disabled flag, Postgres replication validation, and failover procedure.

[Rec] Do not resolve these by guessing in implementation PRs. Record assumptions
or add follow-up docs instead.
