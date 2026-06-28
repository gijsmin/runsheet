include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloudflare-r2"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Object storage bucket, EU residency. Independent of every other stack. The access keys
# the app uses are delivered via SOPS -> Secret Manager (the secrets stack), not here.
inputs = {
  account_id    = local.env.locals.cloudflare_account_id
  bucket_name   = "runsheet-dev"
  jurisdiction  = "eu"
  location      = "weur"
  custom_domain = "files.${local.env.locals.domain}"
  zone_id       = local.env.locals.cloudflare_zone_id
}
