# 0006. Deploy Cloud Run through Terraform (no deployment manifest)

## Status

Superseded — 2026-06-29 by [ADR 0013](0013-self-hosted-vm-ansible-kamal.md) and [ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md).

> Originally accepted 2026-05-28. **Cloud Run was retired** for a self-hosted VM
> ([ADR 0013](0013-self-hosted-vm-ansible-kamal.md)): `api`/`worker` now deploy with **Kamal**
> (`kamal deploy --version <git-sha>`) from **GHCR** images tagged by immutable Git SHA
> ([ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md)). There is no Terraform-owned Cloud Run image and no current-image
> fallback pattern — OpenTofu/Terragrunt no longer deploys compute at all (it manages only the Cloudflare stacks). The
> historical decision below is kept for the record.

## Context

Cloud Run revisions bundle an image **and** config, so image and config changes should land as one reviewed revision
without a second deploy tool fighting Terraform over service state. We also considered a GCS JSON manifest (or version
database) tracking each environment's deployed digest, but that is a second source of state to keep in sync with reality.

## Decision

Deploy Cloud Run services — **image digest and config together** — **through Terraform**, **one stack per service**, with
**no separate deployment manifest**.

- **App change:** build the image, resolve the **new digest**, apply only the changed service stack with that digest.
- **Config-only change:** read the **currently deployed image** from Cloud Run, pass that **explicit digest** into
  Terraform, then apply only the changed service stack. A config-only deploy must **not** accidentally roll the image back.
- **First deploy:** pass an explicit **bootstrap image** digest.
- The deploy workflow **always passes an explicit image digest** into Terraform. Cloud Run modules must have **no mutable
  fallback image and no stale default image** after bootstrap.
- **Deploy by digest, never `latest`.**

No GCS manifest or version database initially — the state we need already exists elsewhere:

- **Current deployed image** → discoverable from Cloud Run directly.
- **Version ↔ tag ↔ digest mapping** → `package.json` + Changesets + Artifact Registry.
- **Infrastructure state** → Terraform state, which stays infrastructure state and is **not** an app-version database.

See [terraform-terragrunt.md](../docs/terraform-terragrunt.md), [cloud-run.md](../docs/cloud-run.md), and
[releases-and-versioning.md](../docs/releases-and-versioning.md).

## Consequences

- One source of truth for Cloud Run state (Terraform); no drift between a deploy tool and Terraform.
- Only changed service stacks are applied, so deploys stay fast and isolated.
- "What's deployed" is answered by querying Cloud Run — no manifest to keep in sync.
- Config-only applies need a step to read the live digest first (handled by the workflow), which also prevents
  accidental image rollback.
- A formal deployment ledger can be added later if a real audit need appears — tracked in
  [open-questions.md](../docs/open-questions.md).

## Alternatives considered

- **`gcloud run deploy` outside Terraform** — causes drift; Terraform would revert config.
- **GitOps controller** — more machinery than needed now.
- **GCS deployment manifest / version database now** — premature; a second state to reconcile without a current need.
