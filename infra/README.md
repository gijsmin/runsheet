# Runsheet Infrastructure

Runsheet infrastructure is split by ownership:

| Area | Owner | Path |
| --- | --- | --- |
| Cloud resources | OpenTofu | `infra/tofu` |
| Host bootstrap/configuration | Ansible | `infra/ansible` |
| Docker rollout | Kamal | `infra/kamal` |
| Encrypted runtime secrets | SOPS/age | `infra/secrets` |
| Operator command surface | Taskfile | `Taskfile.yml`, `infra/taskfile` |
| Reusable implementation scripts | Shell/Node helpers | `infra/scripts`, `infra/ci` |

`api` and `worker` deploy to the GCP VM (project `ado-prd`) through Kamal. `web`, `dashboard`, and `external` remain Cloudflare Pages deployments through Wrangler CI workflows; they are not Kamal apps.

## Commands

Use Taskfile as the stable operator interface:

```bash
task infra:check
task infra:fmt
task infra:plan ENV=dev
task infra:apply ENV=dev STACK=dns
task infra:bootstrap ENV=dev
task infra:provision ENV=dev
task infra:deploy APP=api ENV=dev VERSION=<git-sha>
task infra:deploy APP=api ENV=dev              # config/secret-only redeploy using current immutable image
task infra:deploy-tool TOOL=docker-socket-proxy ENV=dev MODE=--config-only
task infra:deploy-tool TOOL=otel-collector ENV=dev MODE=--config-only
infra/scripts/observability-smoke-test dev
task infra:secrets:edit ENV=dev APP=api
task infra:backup ENV=dev
```

`infra/scripts` is lower-level plumbing for Taskfile and CI. Do not add a separate operator command directory.

## Safety

- Do not run live applies, imports, production deploys, or secret decryption as part of structural refactors.
- Preserve the current R2/S3 backend keys unless a state migration is explicitly approved.
- Production deploys, production Ansible runs, production OpenTofu applies, and infra tool deploys are manual workflows.
- Do not deploy `latest`; VM apps use immutable Git SHA or explicit release tags.
- PR5 adds monitoring deployment config only. Do not run the monitoring playbook
  until the monitoring VM, inventory, and SOPS secrets are intentionally ready.
- After an approved observability deploy, use
  `infra/scripts/observability-smoke-test <dev|prd>` to verify the app VM ->
  collector -> gateway path.

More detail:

- [Overview](docs/overview.md)
- [Environments](docs/environments.md)
- [Deploy runbook (full flow, every command)](DEPLOY.md)
- [Secrets](docs/secrets-sops.md)
- [Cost strategy](docs/cost-strategy.md)
- [Docker images](docs/docker-images.md)
- [Cloudflare Pages](docs/cloudflare-pages.md)
