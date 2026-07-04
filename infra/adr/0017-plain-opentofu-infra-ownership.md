# 0017. Plain OpenTofu infrastructure ownership

## Status

Accepted — 2026-07-01. Supersedes the active parts of
[ADR 0012](0012-use-opentofu-as-iac-engine.md) that retained Terragrunt, and
clarifies the post-VM ownership model from
[ADR 0013](0013-self-hosted-vm-ansible-kamal.md) through
[ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md).

> **Superseded in part by [ADR 0018](0018-gcp-vm-consolidation.md).** The AWS-VM / import-first ownership and the "no GCP" constraint are replaced: OpenTofu owns GCP VMs in `ado-prd`, and the old dev VM is recreated (not imported). The broader OpenTofu-for-cloud / Ansible-for-host / Kamal-for-containers model and the R2 state layout stand.

## Context

The current infrastructure tree is split across historical GCP-era folders,
Terragrunt live stacks, Ansible host setup, Kamal deploy configs, SOPS secrets,
and shell scripts. The accepted runtime direction is still a simple VM-based
deployment: API and worker run as Docker containers with Kamal, host services
are configured by Ansible, secrets are SOPS/age dotenv files, and static
frontends deploy to Cloudflare Pages.

The repository needs clearer ownership boundaries without introducing a new
orchestrator, replacing working deploys, or moving state recklessly.

## Decision

- Use **plain OpenTofu** roots and modules for cloud resources. Terragrunt is
  removed only after equivalent plain roots validate against the existing remote
  state layout.
- Keep the existing **Cloudflare R2/S3 remote state bucket and state object keys**
  during the structural migration. State key cleanup, imports, and live applies
  are separate approved operations.
- OpenTofu owns Cloudflare DNS, Cloudflare Access, R2, and AWS VM/EIP/security
  group definitions. Existing AWS resources are documented for import first; the
  refactor does not recreate or re-address the live VM.
- Cloudflare Pages remains the host for `web`, `dashboard`, and `external`.
  OpenTofu should manage Pages projects, custom domains, and related DNS only
  where import/management is safe. CI/CD continues to build and deploy Pages
  assets with Wrangler/direct upload. Pages is never deployed by Kamal.
- Kamal owns Docker rollout for `api`, `worker`, and internal tools only.
  Production deploys use immutable SHA or explicit release tags, never `latest`.
- Ansible owns host bootstrap and operational host configuration only: users,
  security, firewall, Docker, Postgres, Valkey, backups, log rotation, unattended
  upgrades, and tool data directories. Ansible does not deploy app containers.
- SOPS/age dotenv files remain the source of truth for secrets. Decryption only
  happens at deploy/provision time and plaintext files are temporary.
- Taskfile becomes the stable operator interface. Scripts are lower-level
  reusable implementation details called by Taskfile and CI.
- Production deploys, infra applies, production Ansible runs, internal tool
  deployments, imports, and risky database migrations remain explicit/manual and
  GitHub Environment-gated where appropriate.

## Constraints

Do not introduce Kubernetes, Docker Swarm, Helm, Pulumi, GCP, Cloudflare Tunnel,
ACM/Total TLS, per-app reverse proxies, Twenty CRM, FreeScout, Zammad, PostHog,
or self-hosted error tracking as part of this refactor.

## Consequences

- Infrastructure ownership is easier to reason about: OpenTofu for cloud,
  Ansible for host, Kamal for containers, SOPS for secrets, Taskfile for
  operators, CI helpers for automation decisions.
- Terragrunt removal reduces toolchain surface area, but only after validation.
- Cloudflare Pages import is intentionally phased because Pages environment
  variables and project settings can be risky to take over blindly.
- Current deploys remain usable through compatibility wrappers during the
  transition.

## Alternatives considered

- **Keep Terragrunt indefinitely** — rejected unless plain OpenTofu validation
  exposes real risk. The target structure favors direct roots with explicit
  backend/provider files.
- **Move frontends to Kamal** — rejected. Current frontends are static Pages
  deployments and should remain that way.
- **Manage all Pages projects immediately** — rejected as a phase-1 requirement.
  Import is safe only after inspecting project settings and secret environment
  variables.
