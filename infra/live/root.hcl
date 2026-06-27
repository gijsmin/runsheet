# Root Terragrunt config, included by every live stack.
#
# Responsibilities:
#   - Configure GCS remote state, with a SEPARATE state object per stack
#     (prefix = the stack's path under live/).
#   - Generate the google provider for each stack (modules carry no provider block).
#
# Concrete values come from the nearest env.hcl (e.g. dev/env.hcl), which in turn
# carries placeholders sourced from the shared bootstrap outputs.

locals {
  env_vars = read_terragrunt_config(find_in_parent_folders("env.hcl"))

  project_id    = local.env_vars.locals.project_id
  region        = local.env_vars.locals.region
  state_bucket  = local.env_vars.locals.state_bucket
  state_project = local.env_vars.locals.state_project
}

# IaC engine: OpenTofu (ADR 0012). Terragrunt 1.0.6 already defaults to `tofu`, but pinning it here makes every
# stack resolve the same engine regardless of PATH (e.g. a machine that also has HashiCorp `terraform` installed).
# `terraform_binary` is honored and NOT flagged by the `deprecated-configs` strict control in 1.0.6; CI may also set
# TG_TF_PATH=tofu. Applies to every live stack via `include "root"`.
terraform_binary = "tofu"

# One state file per stack. The bucket is the shared bootstrap state bucket
# (output: state_bucket_name); the prefix isolates each stack's state.
remote_state {
  backend = "gcs"

  generate = {
    path      = "backend.tf"
    if_exists = "overwrite_terragrunt"
  }

  config = {
    project  = local.state_project
    bucket   = local.state_bucket
    prefix   = path_relative_to_include()
    location = local.region
  }
}

# Provider is generated per stack so reusable modules stay provider-block-free.
# user_project_override + billing_project: CI's deploy SA lives in the SHARED project, so without
# this, its cross-project API calls quota against ado-shared (which doesn't enable pubsub /
# servicenetworking / sqladmin / ...) and fail "API not enabled". Billing them to THIS env project —
# which enables those APIs via its own project-services stack — is the standard cross-project-SA
# pattern, and is a no-op for an operator already running in the env project.
generate "provider" {
  path      = "provider.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<-EOT
    provider "google" {
      project               = "${local.project_id}"
      region                = "${local.region}"
      user_project_override = true
      billing_project       = "${local.project_id}"
    }
  EOT
}

# Cloudflare provider, generated for every stack. It is inert unless the stack declares
# cloudflare_* resources (only the cloudflare-* stacks do). v5: the provider block takes
# no account_id/zone_id — those are set per resource. Auth is the CLOUDFLARE_API_TOKEN
# env var, so no secret is ever written into generated files or state.
generate "cloudflare_provider" {
  path      = "provider_cloudflare.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<-EOT
    provider "cloudflare" {}
  EOT
}
