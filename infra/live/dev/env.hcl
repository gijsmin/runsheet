# Dev environment inputs shared by all dev stacks.
#
# All identifiers are EXAMPLE PLACEHOLDERS — set real values (no secrets) before applying.
# `state_bucket` / `state_project` come from the shared bootstrap outputs
# (state_bucket_name, and the shared project that owns it).

locals {
  env = "dev"

  project_id = "runsheet-dev" # example placeholder — the dev runtime project

  region = "europe-west4"

  state_bucket  = "runsheet-shared-tfstate"
  state_project = "runsheet-shared"

  cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
  cloudflare_zone_id    = "844555a4955d53b80527931c46673964"

  domain                       = "dev.runsheet.events"
  web_pages_project_name       = "runsheet-web-dev"
  dashboard_pages_project_name = "runsheet-dashboard-dev"
}
