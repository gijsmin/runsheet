# Infrastructure Overview

Runsheet runs `api` and `worker` as Docker containers on a **GCP** VM, deployed
with Kamal over SSH. Frontends (`web`, `dashboard`, `external`) are Cloudflare
Pages direct-upload apps. All long-running VMs live in one GCP project — `ado-prd`
([ADR 0018](../adr/0018-gcp-vm-consolidation.md)); AWS is no longer the app-VM
target (kept only for SES, AI/tooling experiments, and temporary workloads).

## Ownership

- **OpenTofu** owns cloud resources: GCP VMs (dev/prd/monitoring), Cloudflare DNS,
  Access, R2 buckets, and Pages projects where import is safe. Plain roots live
  under `infra/tofu/envs/<env>/…` with backend/provider files per root; state is
  the R2/S3 backend with stable keys — never migrate keys without an approved plan.
- **Ansible** owns host setup only: Docker, deploy user, firewall/security,
  Postgres, Valkey, backups, log rotation, unattended upgrades, and directories.
  It does not deploy app containers.
- **Kamal** owns Docker rollout for `api`, `worker`, and infra tools, and is the
  only reverse-proxy layer (kamal-proxy). Deploys use immutable Git-SHA images,
  never `latest`.
- **SOPS/age** owns runtime secrets, decrypted only at deploy/provision time
  ([secrets-sops.md](secrets-sops.md)).
- **Taskfile** is the operator interface (`task infra:*`); scripts under
  `infra/scripts` are the lower-level implementation.

## Topology

- `api`: container on the VM, routed by `kamal-proxy` (TLS, health checks).
- `worker`: container on the VM, single instance, no public route.
- `web` / `dashboard` / `external`: Cloudflare Pages projects, deployed by
  Wrangler CI ([cloudflare-pages.md](cloudflare-pages.md)).
- Postgres and Valkey: host services configured by Ansible.
- `docker-socket-proxy`: Kamal tool exposing a read-only Docker API for the Alloy agent.
- `alloy`: host-network Grafana Alloy agent (Ansible role via
  `provision-server`, systemd container), ships telemetry to `otel.runsheet.events`.

Container images (`api`, `worker`, migrator) are documented in
[docker-images.md](docker-images.md).

## Observability

Operational: API/worker health checks via deploy scripts; host logs via
journald/Docker. Technical observability (Grafana LGTM/OpenTelemetry) is documented
under [../../docs/observability/README.md](../../docs/observability/README.md).
Dozzle, Beszel, and Uptime Kuma were never deployed and are not part of the stack.

## Start here

```bash
task infra:check                    # local validation — no applies, deploys, or secrets
task infra:plan  ENV=dev STACK=dns  # plan a cloud stack
task infra:apply ENV=dev STACK=dns  # apply (production is approval-gated)
```

See [environments.md](environments.md) for the per-environment VM layout and
[../DEPLOY.md](../DEPLOY.md) for the full deploy runbook (setup, CI/CD, deploy, recovery).
