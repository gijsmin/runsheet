# 0016. SOPS+age secrets, GHCR registry, Kamal deploy-by-Git-SHA; retire OpenTofu/KMS/Artifact Registry

## Status

Accepted — 2026-06-29. Supersedes [ADR 0004](0004-use-sops-secret-manager.md) (SOPS→GCP KMS→Secret Manager),
ADR 0005 + ADR 0006
(Terraform/Terragrunt deploy), and [ADR 0012](0012-use-opentofu-as-iac-engine.md) (OpenTofu engine). The GCP/OpenTofu
stack, GCP workflows, and GCP-KMS secrets are removed in the final migration step, only after the VM path is green.

> **Superseded in part by [ADR 0018](0018-gcp-vm-consolidation.md).** OpenTofu now manages all Runsheet VMs, so the "keep OpenTofu out of the VM" rejection no longer holds. SOPS/age secrets, GHCR, and Kamal deploy-by-SHA are unchanged.

## Context

The VM stack (ADRs 0013–0015) needs secret management, an image registry, and a deploy mechanism that are
provider-portable and not tied to GCP. The repo previously used SOPS encrypted to a GCP KMS key, images in GCP
Artifact Registry, and Terraform/Terragrunt (OpenTofu) to apply Cloud Run revisions.

## Decision

- **Secrets:** SOPS encrypted with **age** (no cloud KMS), as dotenv `*.env.enc` files under `infra/secrets/<env>/`.
  CI decrypts with an `SOPS_AGE_KEY` secret; deploy scripts write a temporary Kamal secrets file and clean it up. An
  age `creation_rule` is added to the existing `infra/secrets/.sops.yaml` alongside the legacy KMS rule until the latter
  is removed.
- **Registry:** **GHCR** (`ghcr.io/gijsmin/runsheet-{api,worker,migrator}`), images tagged by immutable **Git SHA**
  (no `latest` for deploys).
- **Deploy:** **Kamal** over SSH, `kamal deploy --version <git-sha>`; no Terraform/OpenTofu, no deployment manifest in a
  cluster. Migrations run via a dedicated SHA-tagged migrator image (manual + approval-gated for prod).

## Consequences

- Portable, cloud-agnostic secrets (age) and deploys (Kamal) — aligned with the provider-portability goal.
- One fewer toolchain (no OpenTofu/Terragrunt) and no managed-secret bill.
- The age private key becomes a critical operator secret (held in CI as `SOPS_AGE_KEY`, and by operators locally).

## Alternatives considered

- **Keep SOPS→GCP KMS** — rejected: re-couples the portable VM stack to GCP for decryption.
- **Keep OpenTofu to manage the VM** — rejected: Kamal + Ansible cover provisioning and deploy without IaC state for a single box.
- **Deploy `latest` tags** — rejected: immutable Git-SHA tags are required for reproducible, rollback-able deploys.
