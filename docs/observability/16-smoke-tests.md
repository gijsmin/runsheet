# Smoke Tests

[Rec] PR7 adds operator checks only. These checks do not deploy, run
OpenTofu, change app code, or require customer data.

## Command

Run after the app VM local collector, monitoring gateway, and DNS are deployed:

```bash
infra/scripts/observability-smoke-test dev
infra/scripts/observability-smoke-test prd
```

Default mode does not read secrets. It checks:

- `runsheet-otel-collector` is running on the app VM.
- The local collector listens on `127.0.0.1:4318`.
- The local collector listens on `172.17.0.1:4318` when that bridge address
  exists.
- Running `api` and `worker` containers use
  `OTEL_EXPORTER_OTLP_ENDPOINT=http://host.docker.internal:4318`.
- Running `api` and `worker` containers have a `host.docker.internal`
  ExtraHosts mapping.
- `https://otel.runsheet.events/` resolves over TLS and reaches nginx.
- An unauthenticated OTLP request receives the expected nginx/gateway auth
  rejection. This verifies Cloudflare Access is not protecting ingestion.

## Optional Test Span

Use `--send-span` only when the server token is available in the shell:

```bash
RUNSHEET_OTEL_SERVER_TOKEN=<token> infra/scripts/observability-smoke-test dev --send-span
```

The script does not print the token. It sends one small OTLP/HTTP JSON span
with:

- `service.name=smoke`
- `service.namespace=runsheet`
- `deployment.environment=dev|prd`

The span contains no customer data and does not require app code changes.

## Expected Path

Target path:

```txt
app container -> local collector -> otel.runsheet.events -> gateway collector -> SigNoz
```

From inside app containers, the endpoint is
`http://host.docker.internal:4318`. Host `localhost` is not the container path.

## Failure Meaning

- App container env or ExtraHosts failure: inspect Kamal rendered config and
  redeploy the affected app when approved.
- Local listener failure: inspect the local collector Kamal tool and collector
  config.
- `otel.runsheet.events` TLS/root failure: inspect Cloudflare DNS, nginx, and
  the monitoring VM.
- OTLP unauthenticated status other than `401`: inspect nginx token auth and
  confirm Cloudflare Access is not enabled for ingestion.
