# Prd environment inputs shared by all prd stacks.
#
# NOTE: today only the Cloudflare stacks exist under live/prd — they have no GCP
# dependency, so prd's public surface (runsheet.events) can be managed before the prd
# GCP foundation (project-services, iam, network, cloud-sql, pubsub, secrets) is built.
# `project_id` / `region` below are placeholders so the shared GCS state backend resolves.
#
# All identifiers are EXAMPLE PLACEHOLDERS — set real values (no secrets) before applying.

locals {
  env = "prd"

  project_id = "runsheet-prd" # example placeholder — future prd runtime project

  region = "europe-west4"

  state_bucket  = "runsheet-shared-tfstate" # example placeholder — shared bootstrap bucket
  state_project = "runsheet-shared"         # example placeholder — shared project that owns the bucket

  cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
  cloudflare_zone_id    = "d485fdb811da508065d6e7699cbd2cba"

  domain                       = "runsheet.events"
  web_pages_project_name       = "runsheet-web-prd"
  dashboard_pages_project_name = "runsheet-dashboard-prd"
}
