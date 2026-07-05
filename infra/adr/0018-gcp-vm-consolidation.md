# 0018. GCP VM consolidation — OpenTofu-managed app VMs on GCP (`ado-prd`)

## Status

Accepted — 2026-07-03. Supersedes the **AWS EC2** app-VM choice of
[ADR 0013](0013-self-hosted-vm-ansible-kamal.md), the "keep OpenTofu out of the
VM" rejection in [ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md), and the
AWS-VM / import-first ownership plus the "no GCP" constraint in
[ADR 0017](0017-plain-opentofu-infra-ownership.md). Reaffirms
[ADR 0011](0011-keep-dev-prd-environment-naming.md) (`dev`/`prd` naming, not
`prd1`) and [ADR 0012](0012-use-opentofu-as-iac-engine.md) (OpenTofu). The
Ansible + Kamal self-hosted model, SOPS/age secrets, GHCR registry, Cloudflare
Pages frontends, and the R2/S3 remote state layout are unchanged.

## Context

The runtime is still a self-hosted VM per ADR 0013 — provider-portable by design
("nothing depends on AWS beyond the VM itself"). Two things have shifted since:
the **monitoring** VM already runs on GCP, and the project has more GCP credits
and wants a single provider model. The earlier decisions to keep app VMs on AWS
EC2 (0013), to leave the VM outside OpenTofu (0016), and to forbid GCP (0017) now
block that direction. GCP is simply the next host inventory for the same
Ansible/Kamal stack.

## Decision

- **OpenTofu manages all long-running Runsheet VMs** (dev, prd, monitoring) via the
  reusable `modules/vm-gcp`, called from thin per-env roots under
  `infra/tofu/envs/<env>/gcp`, with state in the existing R2 bucket
  (`<env>/gcp/default.tfstate`). No state renames.
- **GCP is the default provider.** One project — **`ado-prd`** — holds every VM,
  static IP, persistent disk, firewall, and service account. Environment
  separation is by Terraform root, DNS, label, VM name, firewall tag, and secrets
  — **not** by project. A future per-project split (`ado-dev`/…) stays possible;
  avoid project-specific assumptions that would block it.
- **Naming:** `run-*` resources — `run-dev` / `run-prd` / `run-monitoring`, with
  `-ip` / `-data` suffixes and matching firewall tags. Labels stay readable
  (`project=runsheet`, `environment`, `role`, `managed_by=tofu`). `prd1` is
  retired in favour of `prd`. Telemetry `service.name` (`api`/`worker`) is
  unchanged.
- **Layout:** dev/prd/monitoring on `e2-standard-2` in `europe-west4` (dev/prd in
  `-a`, monitoring in `-b`), static external IPs, persistent data disks.
- **Dev schedule:** dev auto-starts 09:00 and stops 22:00 Europe/Amsterdam daily
  (native GCP instance schedule); prd and monitoring are always on.
- **Migration, not import:** the manually-created AWS dev VM is **not** imported.
  A new GCP dev VM is created, dev is migrated onto it, then the old VM is deleted
  **manually** after validation. Production follows only after dev succeeds.
- **AWS is no longer the app-VM target.** It remains available for SES, AI/tooling
  experiments, and temporary workloads. The AWS VM roots and `modules/aws-vm` are
  removed (never applied, no state).
- **`prd2`** (future standby / manual failover, likely GCP `europe-west4-b`) is
  documented but not created.

## Consequences

- One provider and one project — simpler operations and uses GCP credits.
- Dev runs ~395 h/month (~54% of always-on), trimming dev compute cost; disks and
  the static IP still bill while dev is stopped, and dev is unreachable
  22:00–09:00 (CI deploys outside the window fail).
- Machines start modest (`e2-standard-2`) and resize on observed CPU / memory /
  disk / Postgres / monitoring-stack pressure; monitoring likely needs a bigger
  disk before a bigger machine.
- The monitoring VM is renamed `run-monitoring`; the `grafana-lgtm` role's
  persistent-disk `by-id` path tracks the new disk name.
- One project means environment isolation rests on discipline (separate roots,
  tags, secrets) rather than project boundaries — revisit if isolation needs grow.

## Alternatives considered

- **Stay on AWS EC2 for app VMs** — rejected: GCP credits + single-provider
  simplicity; monitoring is already GCP and the stack is provider-portable.
- **Separate GCP projects per environment** — rejected for now: one project is
  simpler and credit-friendly; split later if isolation needs grow.
- **Import the old manual dev VM into Terraform** — rejected: recreate-and-migrate
  is cleaner than importing a hand-built box; delete the old VM manually after cutover.
- **A `vm-app-gcp` wrapper module over `vm-gcp`** — rejected: one reusable module
  plus thin tfvars-driven roots avoids an extra tiny module.
