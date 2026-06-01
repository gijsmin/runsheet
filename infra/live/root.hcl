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
generate "provider" {
  path      = "provider.tf"
  if_exists = "overwrite_terragrunt"
  contents  = <<-EOT
    provider "google" {
      project = "${local.project_id}"
      region  = "${local.region}"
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
