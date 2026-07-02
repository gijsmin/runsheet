# Target Architecture

[Rec] SigNoz is the only in-repo technical observability system for logs,
traces, metrics, backend errors, dashboards, and alerts. Product analytics stays
out of scope.

## Hosts

- `dev`: current AWS app VM with API, worker, Postgres, Valkey, and local OTel
  collector.
- `prd1`: active production AWS app VM with API, worker, Postgres primary,
  Valkey, and local OTel collector.
- `prd2`: planned/prepared conceptually, but not created yet. A future
  Terraform/OpenTofu stack should default to `enable_prd2 = false` or an
  equivalent no-create flag. It must not run workers, receive traffic, or appear
  in active Kamal deploy targets until a future failover plan enables it.
- `monitoring`: GCP `e2-standard-2` VM for SigNoz, gateway collector, static
  external IP, and persistent data disk.

## Naming

[Rec] SigNoz service names stay short and environment-neutral:

- `api`
- `worker`
- `dashboard`
- `external`
- `web`
- `postgres`
- `valkey`
- `collector`
- `host`

[Rec] Do not put `runsheet`, `run`, `dev`, or `prd` in `service.name`.
Environment belongs in `deployment.environment=dev|prd`. Host identity belongs
in `host.name=dev|prd1|prd2|monitoring`.

## Domains

Selected:

- `monitoring.runsheet.events`: SigNoz UI.
- `otel.runsheet.events`: OTLP ingestion.

Rejected:

- `rum.runsheet.events`
- `signoz.runsheet.events`
- `monitor.runsheet.events`
- `uptime.runsheet.events`
- `status.runsheet.events`
- `o.runsheet.events`

[Rec] Rejected domains may appear in docs only as rejected alternatives,
historical context, or "do not use" statements.

## Cloudflare

- `monitoring.runsheet.events` is proxied and protected by Cloudflare Access.
- `otel.runsheet.events` is proxied and must never be Cloudflare
  Access-protected.
- Use WAF, rate limits, and CORS for ingestion where possible.
- Only HTTPS 443 is public. Raw SigNoz UI or OTLP ports must not be exposed.
