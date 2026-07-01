# OpenTofu

OpenTofu owns cloud resources.

Layout:

- `modules/cloudflare-dns`
- `modules/cloudflare-access`
- `modules/cloudflare-pages`
- `modules/cloudflare-r2`
- `modules/aws-vm`
- `envs/dev`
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
