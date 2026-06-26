# Bootstrap (Phase 1 — shared foundation)

The one-time **shared-project foundation** that every other Terraform stack depends on. This is
[Phase 1](../docs/implementation-roadmap.md) of the roadmap and implements the bootstrap sequence in
[terraform-terragrunt.md](../docs/terraform-terragrunt.md) §1 ([ADR 0005](../adr/0005-use-terraform-terragrunt.md),
[ADR 0004](../adr/0004-use-sops-secret-manager.md)).

> **Local state, rarely touched, no runtime infra.** This stack uses **local Terraform state** (it creates the bucket
> remote state will live in) and must **never** contain Cloud Run, Cloud SQL, Pub/Sub, VPC, or Secret Manager runtime
> resources. Those belong to the dev/prd stacks (now implemented under `live/dev` and `live/prd`).

## What it creates

| Resource | Module | Notes |
| --- | --- | --- |
| Shared-project API enablement | [`project-services`](../modules/project-services) | Only the APIs the shared foundation needs. |
| GCS Terraform **state bucket** (versioned, UBLA, public-access prevented) | [`tfstate`](../modules/tfstate) | Backend for the dev/prd stacks. |
| Artifact Registry **Docker repo** | [`artifact-registry`](../modules/artifact-registry) | `…/<project>/runsheet/<service>`. |
| GitHub **Workload Identity Federation** pool + provider | [`github-oidc`](../modules/github-oidc) | Restricted to one repository. |
| **Deploy service account** + WIF impersonation binding | [`github-oidc`](../modules/github-oidc) | Keyless CI auth — no JSON keys. |
| **Plan service account** (read-only) + WIF impersonation | [`github-oidc`](../modules/github-oidc) | infra-plan PR previews; granted state read here + project viewer later. |
| **SOPS KMS** key ring + crypto key | [`sops-kms`](../modules/sops-kms) | For CI decryption of SOPS secrets. |
| Scoped IAM for the deploy SA | this stack | AR writer (repo), state objectAdmin (bucket), KMS decrypt (key). |

## Prerequisites

- The shared GCP project **already exists** with **billing enabled** (this stack does not create projects).
- The **Service Usage** (`serviceusage.googleapis.com`) and **Cloud Resource Manager** (`cloudresourcemanager.googleapis.com`)
  APIs are enabled before the first apply — Terraform needs them to enable everything else (a bootstrap chicken-and-egg).
  They are on by default for most projects; if the first apply errors while enabling services, run
  `gcloud services enable serviceusage.googleapis.com cloudresourcemanager.googleapis.com --project <project>` and re-apply.
- `gcloud` authenticated as a human with enough rights to create these resources the **first** time
  (e.g. project Owner, or a tailored admin set). **This is the one intentional broad-permission moment** — it is a human
  operator running bootstrap locally, not a stored credential. After bootstrap, CI uses the least-privilege deploy SA.
- OpenTofu `>= 1.5` (engine — ADR 0012; Terraform also works) and the Google provider `~> 7.0` (pinned in
  [`versions.tf`](versions.tf)).

## Usage

```sh
cd infra/bootstrap

cp terraform.tfvars.example terraform.tfvars   # then edit — DO NOT commit terraform.tfvars
gcloud auth application-default login           # human creds for the first run only

tofu init       # local state (no backend block; bootstrap is plain tofu, no Terragrunt)
tofu plan
tofu apply
```

## After apply — wire the outputs

```sh
tofu output
```

| Output | Use it for |
| --- | --- |
| `state_bucket_name` | `bucket` in each dev/prd stack's `backend "gcs"` block (with a per-stack `prefix`). |
| `workload_identity_provider` | `google-github-actions/auth` input `workload_identity_provider` (CI). |
| `deploy_service_account_email` | `google-github-actions/auth` input `service_account` (deploy/apply CI). |
| `plan_service_account_email` | `service_account` for the read-only infra-plan workflow (`vars.GCP_PLAN_SERVICE_ACCOUNT`). |
| `artifact_registry_image_path_prefix` | Base for image references: append `/<service>@sha256:<digest>`. |
| `sops_kms_key_id` | `gcp_kms` value in `.sops.yaml`. |

GitHub Actions workflows, `.sops.yaml`, Dockerfiles, and the dev/prd stacks are **not** part of this pass.

## Least privilege

- The **deploy SA** receives only: Artifact Registry **writer** (repo-scoped), state bucket **objectAdmin**
  (bucket-scoped), and SOPS KMS **decrypt** (key-scoped). No `owner`/`editor`, no dev/prd apply rights here — those are
  granted later, narrowly, by the per-environment stacks.
- WIF is restricted to a single repository via the provider attribute condition. The example sets
  `deploy_allowed_branch = "main"`, so only the `main` branch can impersonate the deploy SA. Leaving it `null` allows
  **any ref in the configured repo** (branches, tags, PR refs) to impersonate — use `null` only **temporarily** (e.g.
  during initial setup), then pin a branch.
- No service-account JSON keys are created. CI authenticates by impersonation (OIDC → WIF).

## Migrating bootstrap to remote state (optional, later)

Bootstrap can keep local state indefinitely. To move it into the bucket it created, add a backend block and migrate:

```hcl
# versions.tf (add later, then run: tofu init -migrate-state)
# terraform {
#   backend "gcs" {
#     bucket = "ado-shared-tfstate" # = output state_bucket_name
#     prefix = "bootstrap"
#   }
# }
```

## Safety / scope

- No real secrets, credentials, JSON keys, or real project IDs are committed — `terraform.tfvars` is git-ignored and only
  `terraform.tfvars.example` (placeholders) is tracked.
- No dev/prd runtime resources, no GitHub workflows, no Dockerfiles, no Changesets config, no scripts.
