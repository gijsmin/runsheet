# Live (Terragrunt stacks)

Per-environment Terraform stacks driven by **Terragrunt**. Each leaf directory with a `terragrunt.hcl` is one stack with
its **own state file**. Layout follows [terraform-terragrunt.md](../docs/terraform-terragrunt.md) §2–3.

```
live/
  root.hcl              # root config (included by stacks): GCS remote state (per-stack prefix) + provider generation
  dev/
    env.hcl             # dev inputs (placeholders from bootstrap outputs)
    project-services/   # enable dev-project APIs
    iam/                # runtime service accounts (identities)
    secrets/            # Secret Manager containers + per-SA access (no payloads)
```

> **Prerequisite:** the shared **bootstrap** stack ([../bootstrap](../bootstrap)) must be applied first — it creates the
> GCS state bucket these stacks use, the deploy SA, Artifact Registry, and the SOPS KMS key. Set `state_bucket` /
> `state_project` in `dev/env.hcl` from the bootstrap outputs.

## Tooling

Requires **Terragrunt** (not installed in this repo's toolchain by default) plus Terraform `>= 1.5`. The root config
generates `backend.tf` and `provider.tf` into each stack's `.terragrunt-cache/` at runtime; those are git-ignored.

## State model (Decided)

- **One state object per stack**, keyed by `prefix = path_relative_to_include()` (e.g. `dev/iam`, `dev/secrets`) in the
  shared bootstrap bucket. This keeps blast radius small — a secrets change can't touch IAM state, etc.

## Apply order

1. `dev/project-services` — enable APIs.
2. `dev/iam` — create runtime service accounts.
3. `dev/secrets` — create secret containers and grant each SA access to only its secrets (depends on `iam`).

Run a single stack:

```sh
cd infra/live/dev/iam
terragrunt init
terragrunt plan
terragrunt apply
```

Or the whole dev environment in dependency order:

```sh
cd infra/live/dev
terragrunt run --all -- plan
terragrunt run --all -- apply
```

Phase 2A covers `project-services`, `iam`, and `secrets` only. Cloud SQL, VPC, Pub/Sub, and Cloud Run stacks come in
later phases ([implementation-roadmap.md](../docs/implementation-roadmap.md)).
