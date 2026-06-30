# Root Terragrunt config, included by every live (Cloudflare) stack.
#
# Responsibilities:
#   - Configure Cloudflare R2 (S3-compatible) remote state, one object per stack
#     (key = the stack's path under live/).
#   - Generate the Cloudflare provider for each stack (modules carry no provider block).
#
# Concrete per-env values (Cloudflare account/zone, domain, Pages project names)
# come from the nearest env.hcl (e.g. dev/env.hcl).

# IaC engine: OpenTofu (ADR 0012). Terragrunt 1.0.6 already defaults to `tofu`, but pinning it here makes every
# stack resolve the same engine regardless of PATH (e.g. a machine that also has HashiCorp `terraform` installed).
# `terraform_binary` is honored and NOT flagged by the `deprecated-configs` strict control in 1.0.6; CI may also set
# TG_TF_PATH=tofu. Applies to every live stack via `include "root"`.
terraform_binary = "tofu"

# One state object per stack in Cloudflare R2 (S3-compatible), migrated off the
# retired shared GCS bucket. `key` keeps each stack's <env>/<stack>/default.tfstate
# layout (path_relative_to_include). R2 credentials come from AWS_ACCESS_KEY_ID /
# AWS_SECRET_ACCESS_KEY env vars — never written into the generated file or committed.
#
# A plain `generate` block (not a `remote_state { backend = "s3" }` block) so
# Terragrunt does NOT attempt the AWS-specific bucket management (versioning, SSE,
# DynamoDB locking, public-access blocking) that R2 does not support; the bucket
# is operator-managed and already exists.
generate "backend" {
  path      = "backend.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<-EOT
    terraform {
      backend "s3" {
        bucket = "runsheet-tfstate"
        key    = "${path_relative_to_include()}/default.tfstate"
        region = "auto"

        endpoints = { s3 = "https://1bfee1daa398cd0d6f9a8f09ed4e4de5.eu.r2.cloudflarestorage.com" }

        skip_credentials_validation = true
        skip_region_validation      = true
        skip_requesting_account_id  = true
        skip_metadata_api_check     = true
        skip_s3_checksum            = true
        use_path_style              = false
      }
    }
  EOT
}

# Cloudflare provider, generated for every stack. v5: the provider block takes
# no account_id/zone_id — those are set per resource. Auth is the CLOUDFLARE_API_TOKEN
# env var, so no secret is ever written into generated files or state.
generate "cloudflare_provider" {
  path      = "provider_cloudflare.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<-EOT
    provider "cloudflare" {}
  EOT
}
