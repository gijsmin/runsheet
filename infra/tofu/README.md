# OpenTofu

OpenTofu owns cloud resources.

Layout:

- `modules/cloudflare-dns`
- `modules/cloudflare-access`
- `modules/cloudflare-pages`
- `modules/cloudflare-r2`
- `modules/aws-vm`
- `modules/vm-gcp`
- `envs/dev`
- `envs/monitoring`
- `envs/prd`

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

AWS VM roots are import-first. Do not apply them to existing hosts until the import plan in `envs/<env>/aws/README.md` is followed.

`envs/monitoring` is the PR4 author-only stack for the future SigNoz VM and selected Cloudflare hostnames. It must not be applied in PR4. The stack keeps the monitoring VM, static IP, data disk, firewall, DNS, and Access in one state because they form one logical deployment.

Selected monitoring hostnames:

- `monitoring.runsheet.events` proxied and Cloudflare Access protected
- `otel.runsheet.events` proxied and not Cloudflare Access protected

`prd2` is planned conceptually but is not created yet. A future `prd2` stack should default to `enable_prd2 = false` or an equivalent no-create flag, and `prd2` must not become an active Kamal target or worker host until explicitly enabled by a failover plan.

The existing `envs/prd` state path remains the active production VM state. Any future `prd` -> `prd1` rename requires an explicit state migration plan using `moved` blocks or `tofu state mv`; PR4 does not rename state paths.
