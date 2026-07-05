# Grafana LGTM Deployment

The Grafana LGTM stack runs on a dedicated GCP `e2-standard-2` VM
(`run-monitoring`). All Runsheet VMs run on GCP in project `ado-prd`
(see `infra/adr/0018-gcp-vm-consolidation.md`); the monitoring VM is one of them.
See [ADR 0010](adr/0010-grafana-lgtm-replaces-signoz.md) for why Grafana LGTM
replaced SigNoz.

The VM Terraform/OpenTofu config is in `infra/tofu/envs/monitoring` (author-only;
`tofu apply` is an operator step). The stack itself is provisioned by the
`grafana-lgtm` Ansible role.

## Target VM shape

- GCP machine type: `e2-standard-2`.
- Static external IP.
- Persistent 100GB data disk for the Loki/Tempo/Prometheus stores and Grafana.
- No Local SSD.
- Scale path: grow the data disk first if log/trace volume is the constraint;
  resize to `e2-standard-4` (then larger) via OpenTofu if the UI/querying is slow
  or memory is high. Resize downtime is acceptable during the credit phase.

## Stack

A single Docker Compose project (`grafana-lgtm` role,
`infra/ansible/roles/grafana-lgtm/files/docker-compose.yml`):

- **grafana** (`:3000`) — UI, provisioned datasources + dashboards.
- **loki** (`:3100`) — logs; filesystem store; per-env retention.
- **tempo** (`:3200`, OTLP receiver) — traces; local block store; 14d retention.
- **prometheus** (`:9090`) — metrics; local TSDB; 30d; remote-write receiver.
- **alloy** — the gateway: receives OTLP on `:4319`, fans out to Loki/Tempo/
  Prometheus.

Data lives in Docker named volumes, which land on the persistent data disk via
Docker's data-root (set by the monitoring playbook). There is no SigNoz Foundry
and no ClickHouse.

## Network

- Public HTTPS 443 only. Every stack port binds to `127.0.0.1`.
- `monitoring.runsheet.events` → Grafana (`127.0.0.1:3000`).
- `otel.runsheet.events` → gateway Alloy (`127.0.0.1:4319`).
- Raw public `3000`, `3100`, `3200`, `9090`, `4317`, `4318`, `4319` are not
  allowed; the GCP firewall opens only `22`, `443`, and `4319` (internal VPC,
  tag-scoped, for app-VM→gateway telemetry).

## Reverse proxy and TLS

nginx on the monitoring VM (`grafana-lgtm` role):

- `monitoring.runsheet.events` → `127.0.0.1:3000` (Grafana).
- `otel.runsheet.events` `/v1/*` → `127.0.0.1:4319` (Bearer-token checked at nginx
  against `RUNSHEET_OTEL_SERVER_TOKEN`); the root path returns 404.
- TLS uses a Cloudflare Origin CA certificate/key from SOPS-managed secrets
  (`infra/secrets/monitoring/grafana-lgtm.env.enc`).

Direct origin access is only fully blocked once the GCP HTTPS firewall is narrowed
to Cloudflare IP ranges; the current broad HTTPS shape is kept and
Cloudflare-only origin firewalling remains a hardening follow-up.

## Cloudflare Access

Cloudflare Access protects `monitoring.runsheet.events` (the Grafana UI) only. It
must not protect `otel.runsheet.events`, because ingestion is machine-to-machine.

## Provisioned as code

Datasources and dashboards are provisioned from git in the `grafana-lgtm` role
(`files/grafana/provisioning/` + `files/grafana/dashboards/`): 3 datasources
(Prometheus default, Loki, Tempo, with Tempo↔Loki `trace_id` correlation) and 8
dashboards. See [17 Dashboards](17-dashboards.md).

## Provision + verify

- `task infra:monitoring:provision` (operator) — decrypts the monitoring secrets
  and runs `infra/ansible/playbooks/monitoring.yml`.
- `infra/scripts/observability-smoke-test dev|prd` — remote checks; `--local` runs
  the full Tier-A round-trip against a `task infra:monitoring:up-local` stack.

## Dependency rule

Runsheet apps must keep starting and serving if the monitoring stack is down.
Telemetry export is best-effort and buffered through the local Alloy agents.
