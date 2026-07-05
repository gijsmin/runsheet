# Collector Pipelines

[Found] PR5 adds Alloy configuration but does not deploy it. PR6 wires API
and worker env to the local Alloy agent endpoint.

## Topology

```text
apps -> app VM local Alloy agent -> otel.runsheet.events -> Alloy gateway -> Loki/Tempo/Prometheus
```

## Local Alloy Agent

[Rec] Each app VM runs a local Alloy agent (Ansible `alloy` role, systemd
container on `--network host`). Apps export to the app VM-local agent so
Runsheet does not depend directly on the monitoring VM or public network.

[Found] From inside Kamal app containers, host `localhost` is the container, not
the app VM. PR6 uses:

```text
http://host.docker.internal:4318
```

This reaches the local Alloy agent's OTLP receiver on the app VM.

Target local Alloy agent inputs:

- App OTLP HTTP on `host.docker.internal:4318`.
- Docker/Pino JSON logs through `docker-socket-proxy`.
- Host metrics (node_exporter).
- Container metrics (cadvisor).
- Valkey metrics (Redis exporter).
- Postgres metrics stay disabled pending a dedicated read-only monitor user with
  `pg_monitor`, secret placeholders, and an operator provisioning step; never
  reuse app DB creds.

Target local Alloy agent output:

- ONE OTLP stream over HTTPS 443 to `otel.runsheet.events`.

## Alloy Gateway

[Rec] The monitoring VM runs an Alloy gateway. It receives OTLP from local
Alloy agents and future browser-safe telemetry, then fans out to Loki (logs),
Tempo (traces), and Prometheus (metrics).

Target gateway responsibilities:

- Token validation for server agents (Bearer token checked by nginx).
- CORS policy for browser-safe ingestion when enabled in a future frontend
  telemetry PR.
- WAF and rate-limit compatibility through Cloudflare.
- PII scrubbing and sampling for browser telemetry.
- Bounded queue and retry behavior.

[Found] PR5 enables only the server agent path. Browser telemetry remains a
future documented structure and is not accepted in PR5.

## Ports

[Rec] Public internet sees only HTTPS 443. Raw public `3000`, `3100`, `3200`,
`9090`, `4317`, and `4318` are not allowed. Internal localhost/container use of
these ports is allowed when not publicly exposed.
