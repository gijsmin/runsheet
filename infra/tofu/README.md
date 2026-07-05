# OpenTofu

OpenTofu owns cloud resources.

Layout:

- `modules/cloudflare-dns`
- `modules/cloudflare-access`
- `modules/cloudflare-pages`
- `modules/cloudflare-r2`
- `modules/vm-gcp`
- `envs/dev/gcp`, `envs/dev/cloudflare/*`
- `envs/prd/gcp`, `envs/prd/cloudflare/*`
- `envs/monitoring`

Remote state uses the existing R2/S3 backend and preserves the former state keys. Initialize with:

```bash
tofu init -migrate-state=false
```

State locking is not documented as enabled because it has not been validated against the actual R2 backend.

Common commands:

```bash
task infra:plan ENV=dev STACK=dns
task infra:apply ENV=dev STACK=dns
task infra:plan ENV=dev STACK=pages-web
```

The GCP VM roots (`envs/dev/gcp`, `envs/prd/gcp`) and `envs/monitoring` use the reusable `modules/vm-gcp`. They are author-only: do not apply until the migration/cutover in [../DEPLOY.md](../DEPLOY.md) is approved. All VMs live in one GCP project, `ado-prd` ([ADR 0018](../adr/0018-gcp-vm-consolidation.md)); environment separation is by root, DNS, label, VM name, and firewall tag, not by project. `gcp` is a standalone `tofu-run` stack, deliberately not part of `all`.

`envs/monitoring` is the author-only stack for the monitoring VM (`run-monitoring`, running the Grafana LGTM stack) and selected Cloudflare hostnames. Do not apply it until intentionally ready. The stack keeps the monitoring VM, static IP, data disk, firewall, DNS, and Access in one state because they form one logical deployment.

Selected monitoring hostnames:

- `monitoring.runsheet.events` proxied and Cloudflare Access protected
- `otel.runsheet.events` proxied and not Cloudflare Access protected

`prd2` is planned conceptually but is not created yet. A future `prd2` stack should default to `enable_prd2 = false` or an equivalent no-create flag, and `prd2` must not become an active Kamal target or worker host until explicitly enabled by a failover plan.

Production uses the name `prd` (not `prd1`); the GCP VM is `run-prd` with state key `prd/gcp/default.tfstate`. Existing Cloudflare `prd` state keys are unchanged. Do not migrate state keys without an approved plan.
