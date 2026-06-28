# Dev environment inputs shared by all dev stacks.
#
# All identifiers are EXAMPLE PLACEHOLDERS — set real values (no secrets) before applying.
# `state_bucket` / `state_project` come from the shared bootstrap outputs
# (state_bucket_name, and the shared project that owns it).

locals {
  env = "dev"

  project_id = "ado-dev" # example placeholder — the dev runtime project

  region = "europe-west4"

  state_bucket  = "ado-shared-tfstate"
  state_project = "ado-shared"

  cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
  cloudflare_zone_id    = "9a07eb4d90a7e5ae6f87f5ce5a8f1409"

  domain                       = "dev.runsheet.events"
  web_pages_project_name       = "runsheet-web-dev"
  dashboard_pages_project_name = "runsheet-dashboard-dev"
  external_pages_project_name  = "runsheet-external-dev"
}
