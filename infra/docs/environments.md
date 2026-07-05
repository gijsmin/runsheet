# Environments

All long-running VMs run on GCP in project `ado-prd`, region `europe-west4`, on
`e2-standard-2` (resize on observed pressure). Environment separation is by
Terraform root, DNS, label, VM name, and firewall tag — **not** by GCP project
([ADR 0018](../adr/0018-gcp-vm-consolidation.md)). Telemetry `service.name` stays
`api` / `worker`; `deployment.environment` and `host.name` carry the environment.

| VM | Root | Zone | Name / IP / disk / tag | Schedule |
| --- | --- | --- | --- | --- |
| dev | `infra/tofu/envs/dev/gcp` | `europe-west4-a` | `run-dev` / `run-dev-ip` / `run-dev-data` | start 09:00, stop 22:00 Europe/Amsterdam |
| prd | `infra/tofu/envs/prd/gcp` | `europe-west4-a` | `run-prd` / `run-prd-ip` / `run-prd-data` | always on |
| monitoring | `infra/tofu/envs/monitoring` | `europe-west4-b` | `run-monitoring` / `run-monitoring-ip` / `run-monitoring-data` | always on |

`prd2` (future standby / manual failover, likely `europe-west4-b`) is documented
but not created.

## dev

- GCP VM `run-dev`; Cloudflare Pages projects with `-dev` suffixes.
- Reachable only 09:00–22:00 Europe/Amsterdam (auto start/stop); CI deploys
  outside the window fail until the VM starts.
- `deploy-dev.yml` supports affected-service VM deploys, but is manual-only until
  Actions are green again.

## prd

- GCP VM `run-prd`, always on. The GCP prd root is authored but **not applied**
  until dev is migrated and the production cutover is approved
  (see [../DEPLOY.md](../DEPLOY.md)).
- Production OpenTofu applies, Ansible runs, and deploys require GitHub Environment
  approval.

## monitoring

- GCP VM `run-monitoring` for the Grafana LGTM stack + Alloy gateway; static IP +
  persistent data disk. UI `monitoring.runsheet.events` (Cloudflare Access),
  ingestion `otel.runsheet.events`. Deployment detail lives in
  [../../docs/observability/03-monitoring-deployment.md](../../docs/observability/03-monitoring-deployment.md).

## Hostnames

| Host | Points to |
| --- | --- |
| `api.dev.runsheet.events` / `api.runsheet.events` | dev / prd VM (Kamal proxy) |
| apex, `app{,.dev}`, `external{,.dev}` `.runsheet.events` | Cloudflare Pages |
| `files{,.dev}.runsheet.events` | Cloudflare R2 |
| `monitoring.runsheet.events`, `otel.runsheet.events` | monitoring VM |

## Inputs

- Cloudflare (non-secret): `infra/tofu/envs/dev/env.tfvars`, `…/prd/env.tfvars`.
- GCP VMs: each root's own `terraform.tfvars` (`gcp_project_id = "ado-prd"`,
  region/zone, `admin_cidrs`). Credentials are external (ADC or
  `GOOGLE_APPLICATION_CREDENTIALS`), never committed.
