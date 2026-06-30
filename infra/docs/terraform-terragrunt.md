# OpenTofu & Terragrunt (Cloudflare stacks)

Infrastructure as code for the **Cloudflare** surface only — the Pages projects (`web` / `dashboard` / `external`), DNS,
and the application R2 bucket. The engine is **OpenTofu** (`tofu`) orchestrated by **Terragrunt**
([ADR 0012](../adr/0012-use-opentofu-as-iac-engine.md)); remote state lives in **Cloudflare R2** (S3-compatible).

> **GCP is gone.** OpenTofu/Terragrunt no longer manages any compute, database, or messaging. The `api`/`worker` runtime
> is provisioned with **Ansible** and deployed with **Kamal** ([ADR 0013](../adr/0013-self-hosted-vm-ansible-kamal.md),
> [ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md)) — **not** through Terraform. The previous GCS-state +
> bootstrap-stack + Cloud-Run-image model ([ADR 0005](../adr/0005-use-terraform-terragrunt.md),
> [ADR 0006](../adr/0006-deploy-cloud-run-through-terraform-with-no-deployment-manifest.md)) was superseded by
> [ADR 0016](../adr/0016-sops-age-ghcr-kamal-by-sha.md) and removed in PR #38.

## 1. Layout

```
infra/
  modules/                    # reusable modules (no provider/backend block)
    cloudflare-dns
    cloudflare-pages
    cloudflare-r2
  live/
    root.hcl                  # included by every stack: R2 backend + Cloudflare provider generation
    dev/
      env.hcl                 # dev inputs: account/zone IDs, domain, Pages project names
      cloudflare-pages-web
      cloudflare-pages-dashboard
      cloudflare-pages-external
      cloudflare-dns
      cloudflare-r2
    prd/                      # symmetric with dev
      env.hcl
      cloudflare-pages-web / cloudflare-pages-dashboard / cloudflare-pages-external
      cloudflare-dns / cloudflare-r2
```

Each leaf directory with a `terragrunt.hcl` is **one stack with its own state object**. Every stack `include`s
[`live/root.hcl`](../live/root.hcl), which generates two files into the stack at runtime: the R2 backend (`backend.tf`)
and the Cloudflare provider (`provider_cloudflare.tf`). The modules themselves carry **no** provider or backend block.
Per-env values (`cloudflare_account_id`, `cloudflare_zone_id`, `domain`, Pages project names) come from the nearest
`env.hcl`; the account/zone IDs are **not** secrets.

## 2. Remote state — Cloudflare R2 (Decided)

State lives in Cloudflare R2 via the **S3-compatible** backend, one object per stack, keyed by the stack's path under
`live/` (`<env>/<stack>/default.tfstate`). `root.hcl` emits this with a plain `generate "backend"` block (**not** a
Terragrunt `remote_state { backend = "s3" }` block) so Terragrunt does **not** attempt the AWS-specific bucket
management — versioning, SSE, DynamoDB locking, public-access blocking — that R2 does not support. The state bucket is
**operator-managed and already exists**.

```hcl
# generated into each stack as backend.tf (source of truth: infra/live/root.hcl)
terraform {
  backend "s3" {
    bucket    = "runsheet-tfstate"
    key       = "${path_relative_to_include()}/default.tfstate"
    region    = "auto"
    endpoints = { s3 = "https://<account>.eu.r2.cloudflarestorage.com" }   # <account> = Cloudflare account ID

    skip_credentials_validation = true
    skip_region_validation      = true
    skip_requesting_account_id  = true
    skip_metadata_api_check     = true
    skip_s3_checksum            = true
    use_path_style              = false
  }
}
```

**Credentials — never written into generated files or committed:**

- `AWS_ACCESS_KEY_ID` / `AWS_SECRET_ACCESS_KEY` — an **R2 S3 API token** (this authenticates the *state backend*; it is
  not an AWS account).
- `CLOUDFLARE_API_TOKEN` — the Cloudflare **provider** auth (the generated `provider "cloudflare" {}` block carries no
  inline credentials).

## 3. State boundaries (Decided — limit blast radius)

- **Separate state object per stack** (one per directory above), so only the changed stack is applied.
- **One stack per Cloudflare concern** — `cloudflare-pages-{web,dashboard,external}`, `cloudflare-dns`, `cloudflare-r2`.
- `cloudflare-dns` **depends on** the Pages stacks (it points proxied CNAMEs at each project's `*.pages.dev`), so apply
  the `cloudflare-pages-*` stacks **before** `cloudflare-dns`. `cloudflare-r2` is independent.

## 4. What OpenTofu owns vs. doesn't (Decided)

| OpenTofu/Terragrunt owns | It does **not** own |
| --- | --- |
| Cloudflare Pages projects + custom domains | The `api`/`worker` runtime — **Ansible** provisions, **Kamal** deploys |
| Cloudflare DNS records (apex / `app` / `external`, `www`→apex redirect) | Postgres, Valkey, the VM, backups |
| The **application** R2 bucket `runsheet-<env>` + custom domain (`cloudflare-r2` stack) | The static **site builds + uploads** (wrangler workflows) |
| | Secret payloads (SOPS + age) and the GHCR images |
| | The `runsheet-tfstate` **state** bucket — operator-managed backend, not a managed resource |

## 5. Running a stack

Export the credentials (§2), then run Terragrunt in a stack directory — apply `cloudflare-pages-*` before
`cloudflare-dns`. See [`infra/live/dev/README.md`](../live/dev/README.md).

```sh
cd infra/live/dev/cloudflare-r2   # or any stack
terragrunt init
terragrunt plan
terragrunt apply
```

The engine is pinned to OpenTofu by `terraform_binary = "tofu"` in `root.hcl`, so a machine that also has HashiCorp
`terraform` on `PATH` still resolves the same engine. CI installs `tofu` via `mise` + `.tool-versions` (and may set
`TG_TF_PATH=tofu` for explicit determinism) ([ADR 0012](../adr/0012-use-opentofu-as-iac-engine.md)).

## 6. Deferred

- Policy-as-code (OPA/Sentinel) and drift-detection automation.
- Managing the `runsheet-tfstate` state bucket itself in code (kept operator-managed to avoid the bootstrap
  chicken-and-egg — state cannot manage its own backend).
