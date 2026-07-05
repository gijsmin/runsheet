# Smoke Tests

[Rec] These are operator checks only. They do not deploy, run
OpenTofu, change app code, or require customer data.

## Command

Remote mode runs after the app VM local Alloy agent, monitoring gateway, and DNS
are deployed:

```bash
infra/scripts/observability-smoke-test dev
infra/scripts/observability-smoke-test prd
```

Remote mode does not read secrets. It checks:

- `runsheet-alloy` (the local Alloy agent) is running on the app VM.
- Running `api` and `worker` containers use
  `OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:4318`.
- Running `api` and `worker` containers have a `host.docker.internal`
  ExtraHosts mapping (`host-gateway`).
- `https://monitoring.runsheet.events/` is reachable and Cloudflare
  Access-protected (an unauthenticated request is challenged, never served
  Grafana directly).
- `https://otel.runsheet.events/` resolves over TLS and reaches nginx.
- An unauthenticated OTLP request returns `401` from nginx/gateway auth. This
  verifies Cloudflare Access is not protecting ingestion.

## Local Mode

`--local` runs the full Tier-A path against a local stack started with
`task infra:monitoring:up-local` (or `task infra:monitoring:smoke-local`):

```bash
infra/scripts/observability-smoke-test --local
```

In addition to the local Alloy agent and endpoint checks, local mode verifies:

- Stack readiness: Grafana, Loki, Tempo, Prometheus, and the Alloy gateway all
  report ready.
- Provisioned-as-code: at least 3 datasources and at least 8 dashboards are
  present in Grafana.
- A gateway OTLP round-trip (a test span reaches the gateway and lands in the
  backend).
- Loki index labels stay low-cardinality and request fields (`request_id`,
  `route`, `operationName`) are queryable as structured metadata.

## Optional Test Span

Use `--send-span` (remote mode) only when the server token is available in the
shell:

```bash
RUNSHEET_OTEL_SERVER_TOKEN=<token> infra/scripts/observability-smoke-test dev --send-span
```

The script does not print the token. It sends one small OTLP/HTTP JSON span
with:

- `service.name=smoke`
- `service.namespace=runsheet`
- `deployment.environment=dev|prd`
- `host.name=run-dev|run-prd`
- `vm.role=app`

The span contains no customer data and does not require app code changes.

## Expected Path

Target path:

```txt
app container -> local Alloy agent -> otel.runsheet.events -> Alloy gateway -> Loki/Tempo/Prometheus
```

From inside app containers, the endpoint is
`http://host.docker.internal:4318`. Host `localhost` is not the container path.

## Failure Meaning

- App container env or ExtraHosts failure: inspect Kamal rendered config and
  redeploy the affected app when approved.
- `runsheet-alloy` not running: inspect the Ansible `alloy` role and
  `docker logs runsheet-alloy` on the app VM.
- `monitoring.runsheet.events` served 200 unauthenticated: Cloudflare Access is
  not protecting the Grafana UI — fix the Access policy.
- `otel.runsheet.events` TLS/root failure: inspect Cloudflare DNS, nginx, and
  the monitoring VM.
- OTLP unauthenticated status other than `401`: inspect nginx token auth and
  confirm Cloudflare Access is not enabled for ingestion.
