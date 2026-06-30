# 0005. Terraform modules + Terragrunt live stacks

## Status

Superseded — 2026-06-29 by [ADR 0016](0016-sops-age-ghcr-kamal-by-sha.md).

> Originally accepted 2026-05-28; the engine was refined to OpenTofu by [ADR 0012](0012-use-opentofu-as-iac-engine.md).
> The GCP runtime this IaC provisioned (Cloud Run, Cloud SQL, Pub/Sub, VPC) was retired for a self-hosted VM
> ([ADR 0013](0013-self-hosted-vm-ansible-kamal.md)), and the **GCS remote-state bucket + one-time bootstrap stack** were
> removed in PR #38. Terragrunt + modules live on, **but only for the Cloudflare stacks** (Pages / DNS / R2) with remote
> state now in **Cloudflare R2** — see [terraform-terragrunt.md](../docs/terraform-terragrunt.md). The historical
> decision below is kept for the record.

## Context

We want infrastructure as code across three projects with low blast radius, reusable modules, and per-environment
configuration without copy-paste.

## Decision

Use **Terraform modules** with **Terragrunt** live stacks and **GCS remote state** (versioned) in the shared project.
The live stacks are organized around the **`shared` / `dev` / `prd` project split** (see
[ADR 0001](0001-use-gcp-cloudflare.md) and [gcp-projects.md](../docs/gcp-projects.md)): the **`shared`** project holds the
Terraform state bucket, Artifact Registry, GitHub OIDC/WIF, and (optionally) SOPS KMS keys, while `dev`/`prd` hold the
runtime stacks. Separate state per stack; Cloud SQL and network state separate from Cloud Run state; **one stack per
Cloud Run service**. A one-time **bootstrap** stack (local state) creates the state bucket, OIDC, and Artifact Registry
first. See [terraform-terragrunt.md](../docs/terraform-terragrunt.md).

## Consequences

- Changes are scoped to a single stack — small, reviewable applies.
- Bootstrap chicken-and-egg solved explicitly.
- Some Terragrunt boilerplate; acceptable for the isolation it buys.

## Alternatives considered

- **Plain Terraform workspaces** — weaker isolation, easy to apply the wrong env.
- **Pulumi / CDKTF** — fine, but Terraform/Terragrunt is the most common, lowest-surprise choice here.
