include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloudflare-pages"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Attendee-facing external app on external.<domain>. Direct upload — CI deploys via wrangler
# with --project-name == project_name. No GCP dependency.
inputs = {
  account_id        = local.env.locals.cloudflare_account_id
  project_name      = local.env.locals.external_pages_project_name
  custom_domain     = "external.${local.env.locals.domain}"
  production_branch = "main"
}
