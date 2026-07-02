# Collector Pipelines

[Found] PR5 adds collector configuration but does not deploy it. PR6 wires API
and worker env to the local collector endpoint.

## Topology

```text
apps -> app VM local collector -> otel.runsheet.events -> gateway collector -> SigNoz
```

## Local Collector

[Rec] Each app VM runs a local collector. Apps export to the app VM-local
collector so Runsheet does not depend directly on the monitoring VM or public
network.

[Found] From inside Kamal app containers, host `localhost` is the container, not
the app VM. PR6 uses:

```text
http://host.docker.internal:4318
```

This reaches the local collector on the Docker bridge gateway
`172.17.0.1:4318`. The collector also binds `127.0.0.1:4318` for host-local
checks.

Target local collector inputs:

- OTLP HTTP on localhost.
- Docker JSON logs.
- Host metrics.
- Container metrics through `docker-socket-proxy`.
- Valkey metrics.
- Postgres metrics stay configured only as a disabled/commented future block in
  PR6. Enabling them needs a dedicated monitor user with `pg_monitor`, secret
  placeholders, and an operator provisioning step before collector deployment.

Target local collector outputs:

- OTLP HTTP over HTTPS 443 to `otel.runsheet.events`.

## Gateway Collector

[Rec] The monitoring VM runs a gateway collector. It receives traffic from
local collectors and future browser-safe telemetry, then forwards to SigNoz.

Target gateway responsibilities:

- Token validation for server collectors.
- CORS policy for browser-safe ingestion when enabled in a future frontend
  telemetry PR.
- WAF and rate-limit compatibility through Cloudflare.
- PII scrubbing and sampling for browser telemetry.
- Bounded queue and retry behavior.

[Found] PR5 enables only the server collector path. Browser telemetry remains a
future documented structure and is not accepted in PR5.

## Ports

[Rec] Public internet sees only HTTPS 443. Raw public `8080`, `4317`, and
`4318` are not allowed. Internal localhost/container use of collector ports is
allowed when not publicly exposed.
