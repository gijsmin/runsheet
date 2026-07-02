# Infrastructure Refactor Migration

This document records the phase-1 `infra/` migration plan before files are moved.
It is intentionally conservative: preserve behavior first, then remove duplicate
sources of truth only after references and validation are updated.

## Rules

- Do not run live OpenTofu applies, imports, state moves, production deploys, or
  SOPS decryptions during this refactor.
- Keep the current hosting model: API and worker on the VM with Kamal; internal
  tools on the VM with Kamal; web/dashboard/external on Cloudflare Pages.
- Preserve the current R2/S3 remote state bucket and state object keys in the
  first plain OpenTofu roots.
- Remove Terragrunt only after equivalent plain OpenTofu roots validate.
- Compatibility wrappers are allowed temporarily, but they must be documented as
  deprecated and call the new source of truth.

## Current Tree Classification

| Current path | Classification | Target / notes |
| --- | --- | --- |
| `infra/.gitignore` | keep | Update for `tofu/`, Taskfile, and script paths. |
| `infra/README.md` | rewrite | Replace with ownership overview and Taskfile-first commands. |
| `infra/adr/0001-*` to `infra/adr/0016-*` | keep | Historical record. Add ADR 0017 as the active infrastructure decision. |
| `infra/ansible/.gitignore` | keep | No behavior change. |
| `infra/ansible/README.md` | rewrite | Update paths and clarify Ansible owns host setup only. |
| `infra/ansible/ansible.cfg` | keep | Existing config remains valid. |
| `infra/ansible/inventory/dev.yml` | keep | Preserve until OpenTofu-output inventory sync is proven. |
| `infra/ansible/inventory/prd.yml.example` | keep | Preserve as safe production placeholder. |
| `infra/ansible/playbooks/*.yml` | keep | Host bootstrap/config only; no app container deploys. |
| `infra/ansible/roles/common` | keep | Host baseline. |
| `infra/ansible/roles/docker` | keep | Docker host setup. |
| `infra/ansible/roles/firewall` | keep | UFW/DOCKER-USER hardening. |
| `infra/ansible/roles/kamal` | keep | Existing role name retained in phase 1 to avoid playbook churn; documented as Kamal host prep. |
| `infra/ansible/roles/pgbackrest` | keep | Existing backup role retained in phase 1. |
| `infra/ansible/roles/postgres` | keep | Native Postgres host config. |
| `infra/ansible/roles/security` | keep | SSH hardening/fail2ban/unattended upgrades. |
| `infra/ansible/roles/tools` | removed | Historical tool data directories and backup timer were removed with the unused tools. |
| `infra/ansible/roles/users` | keep | Existing deploy-user role retained in phase 1. |
| `infra/ansible/roles/valkey` | keep | Valkey host service. |
| `infra/bin/_lib.sh` | move | Moved to `infra/scripts/lib/env.sh`; `infra/bin` removed. |
| `infra/bin/_rollout-tools.sh` | removed | Historical internal-tool rollout was removed before SigNoz rollout. |
| `infra/bin/backup-now` | move | Moved to `infra/scripts/backup-now`; public command is `task infra:backup`. |
| `infra/bin/bootstrap-beszel-agent` | removed | Historical Beszel pairing helper was removed before rollout. |
| `infra/bin/bootstrap-dozzle-users` | removed | Historical Dozzle fallback-auth helper was removed before rollout. |
| `infra/bin/bootstrap-server` | move | Moved to `infra/scripts/bootstrap-server`; public command is `task infra:bootstrap`. |
| `infra/bin/bootstrap-tools-secrets` | removed | Historical tool-secret bootstrap was removed before SigNoz rollout. |
| `infra/bin/decrypt-secret` | move | Moved to `infra/scripts/decrypt-secret`; public command is `task infra:secrets:decrypt`. |
| `infra/bin/deploy-api` | rewrite | Replaced by `task infra:deploy APP=api ...` and `infra/scripts/deploy-app`. |
| `infra/bin/deploy-worker` | rewrite | Replaced by `task infra:deploy APP=worker ...` and `infra/scripts/deploy-app`. |
| `infra/bin/deploy-tool` | move | Moved to `infra/scripts/deploy-tool`; public command is `task infra:deploy-tool`. |
| `infra/bin/encrypt-secret` | move | Moved to `infra/scripts/encrypt-secret`; public command is `task infra:secrets:edit`. |
| `infra/bin/migrate` | move | Moved to `infra/scripts/migrate`; database migration remains explicit/manual. |
| `infra/bin/provision-server` | move | Moved to `infra/scripts/provision-server`; public command is `task infra:provision`. |
| `infra/bin/restore-check` | move | Moved to `infra/scripts/restore-check`; documented as a recovery helper. |
| `infra/bin/rollback-api` | rewrite | Replaced by `task infra:rollback APP=api ...` and `infra/scripts/rollback-app`. |
| `infra/bin/rollback-worker` | rewrite | Replaced by `task infra:rollback APP=worker ...` and `infra/scripts/rollback-app`. |
| `infra/bin/rollout-tools-dev` | removed | Historical internal-tool rollout was removed before SigNoz rollout. |
| `infra/bin/rollout-tools-prd` | removed | Historical internal-tool rollout was removed before SigNoz rollout. |
| `infra/bin/tools-backup-now` | removed | Historical internal-tool backup helper was removed with the unused tools role. |
| `infra/bin/verify` | move | Moved to `infra/scripts/verify`; public checks are Taskfile-first. |
| `infra/docker/migrate.Dockerfile` | keep | Migrator image remains separate from app deploys. |
| `infra/docs/ci-cd.md` | rewrite | Document affected-service CI and manual production promotion. |
| `infra/docs/cloudflare-pages.md` | rewrite | Document current Pages inventory and phase-2 import plan. |
| `infra/docs/cost-strategy.md` | keep | Minor path updates only. |
| `infra/docs/docker-images.md` | rewrite | Update Kamal paths and immutable image rules. |
| `infra/docs/environments.md` | rewrite | Update owner boundaries and OpenTofu path. |
| `infra/docs/observability.md` | keep | Minor script path updates only. |
| `infra/docs/operations.md` | rewrite | Taskfile-first operator commands. |
| `infra/docs/operator-setup-checklist.md` | rewrite | Taskfile-first setup checklist. |
| `infra/docs/overview.md` | rewrite | Replace with concise architecture overview. |
| `infra/docs/releases-and-versioning.md` | rewrite | Clarify deployment by SHA/release tag, not changesets/latest. |
| `infra/docs/secrets-sops.md` | rewrite | Update script paths and age-only guidance. |
| `infra/docs/terraform-terragrunt.md` | archive | Superseded by `infra/tofu/README.md`; keep as legacy history if references remain. |
| `infra/hosts/dev.yml` | delete | Replaced by `infra/ansible/inventory/dev.yml` as the single active host connection source. |
| `infra/hosts/prd.yml.example` | delete | Replaced by `infra/ansible/inventory/prd.yml.example`. |
| `infra/kamal/Gemfile` | keep | Pinned Kamal version. |
| `infra/kamal/api/**` | move | Move to `infra/kamal/apps/api/**`. |
| `infra/kamal/worker/**` | move | Move to `infra/kamal/apps/worker/**`. |
| `infra/kamal/tools/**` | keep | Tools remain under `infra/kamal/tools/**`. |
| `infra/live/README.md` | delete | Superseded by `infra/tofu/README.md`; removed after plain OpenTofu roots validated. |
| `infra/live/root.hcl` | delete | Removed after plain OpenTofu roots validated. |
| `infra/live/dev/env.hcl` | rewrite | Converted to `infra/tofu/envs/dev/env.tfvars`. |
| `infra/live/prd/env.hcl` | rewrite | Converted to `infra/tofu/envs/prd/env.tfvars`. |
| `infra/live/*/cloudflare-access/terragrunt.hcl` | rewrite | Replaced with plain OpenTofu roots under `infra/tofu/envs/<env>/cloudflare/access`. |
| `infra/live/*/cloudflare-dns/terragrunt.hcl` | rewrite | Replaced with plain OpenTofu roots under `infra/tofu/envs/<env>/cloudflare/dns`. |
| `infra/live/*/cloudflare-pages-*` | rewrite/import-gated | Replaced with validating roots under `infra/tofu/envs/<env>/cloudflare/pages/*`; import/apply remains gated by Pages inventory. |
| `infra/live/*/cloudflare-r2` | rewrite | Replaced with plain OpenTofu roots under `infra/tofu/envs/<env>/cloudflare/r2`. |
| `infra/modules/cloudflare-access` | move | Move to `infra/tofu/modules/cloudflare-access`. |
| `infra/modules/cloudflare-dns` | move | Move to `infra/tofu/modules/cloudflare-dns`. |
| `infra/modules/cloudflare-pages` | move | Move to `infra/tofu/modules/cloudflare-pages`; usage is phase-2 gated. |
| `infra/modules/cloudflare-r2` | move | Move to `infra/tofu/modules/cloudflare-r2`. |
| `infra/scripts/*.sh` | archive | Legacy GCP-KMS-oriented helpers; archive under `infra/scripts/legacy/` unless still referenced. |
| `infra/secrets/.sops.yaml` | keep | SOPS/age creation rule remains source of truth. |
| `infra/secrets/README.md` | rewrite | Update examples and script paths. |
| `infra/secrets/dev/*.env.enc` | keep | Encrypted secrets remain in place; do not decrypt. |
| `infra/secrets/dev/*.env.enc.example` | move | Move examples to `infra/secrets/examples/dev/` or keep in place if churn is too high. |
| `infra/secrets/prd/*.env.enc.example` | move | Move examples to `infra/secrets/examples/prd/` or keep in place if churn is too high. |

## Phase-2 Cloudflare Pages Inventory

Cloudflare Pages project management is intentionally separated from phase 1
unless the current setup can be imported without risk. For each project, inspect
and document:

- Project name.
- Production branch.
- GitHub repository/source connection.
- Root directory.
- Build command.
- Build output directory.
- Plain environment variables.
- Secret environment variables.
- Custom domains.
- Preview deployment settings.

Repo-known project names to verify against Cloudflare:

- `runsheet-web-dev`
- `runsheet-web-prd`
- `runsheet-dashboard-dev`
- `runsheet-dashboard-prd`
- `runsheet-external-dev`
- `runsheet-external-prd`

If a Pages project contains secret environment variables that OpenTofu would
delete, expose, or overwrite without an approved migration path, leave that
project dashboard-managed and document the blocker.

## State Migration Policy

The first plain OpenTofu roots must use the existing remote state bucket and the
same state object keys. Do not rename state paths in phase 1. Do not enable or
claim state locking until it is tested against the actual R2 backend.

## Compatibility Wrappers

No compatibility wrappers remain under `infra/bin`. Taskfile is the public
operator interface; `infra/scripts` contains reusable implementation helpers for
Taskfile and CI.
