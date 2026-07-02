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
- `envs/prd2`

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

`envs/monitoring` is the PR4 author-only stack for the future SigNoz VM and selected Cloudflare hostnames. It must not be applied in PR4.

The monitoring DNS stack depends on the GCP static IP output. Leave `monitoring_static_ip = ""` until a future approved GCP apply produces the real IP; with an empty IP, the DNS root creates no records.

Selected monitoring hostnames:

- `monitoring.runsheet.events` proxied and Cloudflare Access protected
- `otel.runsheet.events` proxied and not Cloudflare Access protected

`envs/prd2` is prepared but disabled with `enable_prd2 = false`. It is a future standby app VM / Postgres replica / manual failover target, not an active Kamal target and not an active worker host.

The existing `envs/prd` state path remains the active production VM state. Any future `prd` -> `prd1` rename requires an explicit state migration plan using `moved` blocks or `tofu state mv`; PR4 does not rename state paths.
