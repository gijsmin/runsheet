# Terraform & Terragrunt

Infrastructure as code with **Terraform modules** + **Terragrunt** live stacks, **GCS remote state** in the shared
project ([ADR 0005](../adr/0005-use-terraform-terragrunt.md)). Terraform also owns Cloud Run image + config
([ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)). The engine is **OpenTofu**
(`tofu`), orchestrated by Terragrunt ([ADR 0012](../adr/0012-use-opentofu-as-iac-engine.md)); the `.tf` modules and GCS
state are engine-neutral.

> Much of this is now implemented. The layout below remains the intended structure,
> but use the live stack directories and workflow files as the source of truth for
> current state.

## 1. Bootstrap sequence — the chicken-and-egg (Decided)

Remote state needs a bucket; the bucket needs a project; CI needs OIDC; all of it needs *something* to create it before
remote state exists. Resolve it with a one-time bootstrap that starts on **local state**:

1. Create or select the GCP projects (`shared`, `dev`, `prd`) — manually or via a one-time bootstrap stack.
2. Create the **GCS state bucket** in `shared`.
3. **Enable versioning** on the state bucket.
4. Create **GitHub OIDC / Workload Identity Federation**.
5. Create **Artifact Registry** (Docker repo) and **SOPS KMS** key.
6. **Only then** migrate normal env stacks to remote GCS state.

```
infra/
  bootstrap/        # local state initially; rarely touched; NO runtime app infra
  modules/          # reusable Terraform modules
  live/             # Terragrunt live stacks (remote state)
```

The `bootstrap/` stack may keep local state initially (or migrate to the bucket it created). It is touched rarely and
**must not** contain runtime app infra (no Cloud Run, no Cloud SQL).

## 2. Live layout (Decided)

```
infra/live/
  shared/
    project-services
    artifact-registry
    github-oidc
    sops-kms
    tfstate          # if managed post-bootstrap
  dev/
    project-services
    network          # VPC, private service access
    iam
    secrets          # Secret Manager containers + IAM (no payloads)
    pubsub
    cloud-sql
    cloud-run-api
    cloud-run-worker
    cloudflare-pages-web        # marketing Pages project + custom domain
    cloudflare-pages-dashboard  # dashboard Pages project + custom domain
    cloudflare-dns              # apex/app/www records + www->apex redirect
    cloudflare-r2               # EU object-storage bucket
  prd/
    # symmetric with dev — all foundation, cloud-run, and cloudflare stacks now present
    project-services / network / iam / secrets / pubsub / cloud-sql
    cloud-run-api / cloud-run-worker
    cloudflare-pages-web / cloudflare-pages-dashboard / cloudflare-dns / cloudflare-r2
```

Cloudflare stacks are environment-aware (each reads its own `env.hcl`). The `cloudflare` provider is generated for
every stack by `live/root.hcl` (a `provider_cloudflare.tf` alongside the google `provider.tf`); it is inert unless a
stack declares `cloudflare_*` resources, and authenticates via the `CLOUDFLARE_API_TOKEN` env var. `account_id` /
`zone_id` / `domain` come from `env.hcl` (the IDs are not secrets).

## 3. State boundaries (Decided — limit blast radius)

- **Separate state file per stack** (one per directory above).
- **Cloud SQL state is separate from Cloud Run state** — never let a Cloud Run change risk the database.
- **Network state is separate from Cloud Run state.**
- **One stack per Cloud Run service** (`cloud-run-api`/`-worker`) and per Cloudflare concern
  (`cloudflare-pages-web`/`-dashboard`/`cloudflare-dns`/`cloudflare-r2`) so only the changed stack is applied. The
  frontends are Cloudflare Pages, not Cloud Run.

GCS remote state config is illustrative:

```hcl
# example only — not a working backend block
terraform {
  backend "gcs" {
    bucket = "ado-shared-tfstate"   # placeholder
    prefix = "live/dev/cloud-run-api"
  }
}
```

## 4. Current-image fallback pattern (Decided)

Because Terraform owns the Cloud Run image, every apply needs an image reference. How we get it depends on what changed:

| Change kind | Image passed to Terraform |
| --- | --- |
| **App change** | Build the image, resolve its **digest**, pass that digest. |
| **Config-only change** | Read the **currently deployed** image from the Cloud Run service, pass that same image. |
| **First deploy (bootstrap)** | Pass an explicit **bootstrap image** ([cloud-run.md](cloud-run.md) §5). |

This is what lets us avoid a separate version manifest — Cloud Run itself tells us the current image for config-only
applies ([ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)). The same pattern appears in
[ci-cd.md](ci-cd.md).

Example (illustrative, not a script):

```sh
# config-only apply: read current image, reuse it
CURRENT_IMAGE=$(gcloud run services describe dev-api \
  --region europe-west4 --format='value(spec.template.spec.containers[0].image)')
terragrunt apply -var "image=${CURRENT_IMAGE}"   # in live/dev/cloud-run-api
```

## 5. What Terraform owns vs. doesn't (Decided)

| Terraform owns | Terraform does NOT own |
| --- | --- |
| Projects, APIs, VPC, Cloud SQL instance, Pub/Sub, IAM | Secret **payloads** (only containers + IAM) |
| Cloud Run service definition: **image digest + config** | The image **build** (CI builds/pushes) |
| Secret Manager **containers** | Database **migrations** (CI runs them — [operations.md](operations.md)) |

## 6. Deferred

- A formal deployment ledger (GCS manifest / version DB). Skipped initially ([ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)).
- Policy-as-code (OPA/Sentinel), drift detection automation.
