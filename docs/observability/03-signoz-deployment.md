# SigNoz Deployment

[Rec] SigNoz runs on a dedicated GCP `e2-standard-2` VM (`run-monitoring`). All
Runsheet VMs run on GCP in project `ado-prd`
(see `infra/adr/0018-gcp-vm-consolidation.md`); the monitoring VM is one of them.

[Found] The VM Terraform/OpenTofu config exists in `infra/tofu/envs/monitoring`.
PR5 adds deployment configuration, but does not run OpenTofu, Ansible, Foundry,
or deploy SigNoz.

## Target VM Shape

- GCP machine type: `e2-standard-2`.
- Static external IP.
- Persistent data disk for SigNoz and ClickHouse data.
- No Local SSD.
- Resize path: larger `e2-standard-*` shape via Terraform/OpenTofu if needed.
- Resize downtime is acceptable during the credit phase.

## Network

- Public HTTPS 443 only.
- `monitoring.runsheet.events` routes to the SigNoz UI.
- `otel.runsheet.events` routes to OTLP HTTP ingestion.
- Raw public `8080`, `4317`, and `4318` are not allowed.
- SigNoz Foundry output is patched through Foundry-supported JSON Patch to bind
  raw UI and OTLP ports to `127.0.0.1`.

## Deployment Config

[Found] PR5 adds:

- `infra/ansible/playbooks/monitoring.yml`.
- `infra/ansible/roles/signoz`.
- `infra/ansible/inventory/monitoring.yml.example`.

[Rec] Use SigNoz Foundry as the compose generator. Do not commit generated
compose output. The role renders `casting.yaml` and runs `foundryctl cast`.

[Assumption] Foundry v0.2.11 currently generates:

- `signoz-signoz-0` with `8080:8080`.
- `ingester` with `4317:4317` and `4318:4318`.

The casting file uses `test` operations before replacing those ports with
loopback binds. If Foundry changes the generated shape, provisioning should fail
closed rather than expose raw ports.

## Reverse Proxy and TLS

[Found] PR5 uses nginx on the monitoring VM:

- `monitoring.runsheet.events` -> `127.0.0.1:8080`.
- `otel.runsheet.events` -> local gateway collector on `127.0.0.1:4319`.
- TLS uses Cloudflare Origin CA certificate/key from SOPS-managed placeholders.

[Open] Direct origin access is only blocked when the GCP HTTPS firewall allows
Cloudflare IP ranges only. PR5 keeps the existing broad HTTPS firewall shape and
documents Cloudflare-only origin firewalling as a hardening follow-up.

## Cloudflare Access

[Rec] Cloudflare Access protects `monitoring.runsheet.events` only. It must not
protect `otel.runsheet.events`, because ingestion is machine-to-machine and may
later include browser-safe telemetry.

## Dependency Rule

[Rec] Runsheet apps must keep starting and serving if SigNoz is down. Telemetry
export is best-effort and buffered through local collectors.
