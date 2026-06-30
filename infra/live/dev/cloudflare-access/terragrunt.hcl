include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloudflare-access"
}

locals {
  env        = read_terragrunt_config(find_in_parent_folders("env.hcl"))
  account_id = local.env.locals.cloudflare_account_id
}

inputs = {
  account_id            = local.account_id
  allowed_emails        = ["gijsmin@gmail.com"]
  allowed_email_domains = ["runsheet.events"]

  # PRIVATE admin tools only — the public status page (status-dev.runsheet.events) gets NO
  # Access app and stays reachable. Single-level hosts on the apex → free Universal SSL covers
  # them, so no ACM/Total TLS anywhere.
  apps = {
    logs    = { name = "Runsheet Logs (Dozzle) — dev", domain = "logs-dev.runsheet.events" }
    monitor = { name = "Runsheet Monitor (Beszel) — dev", domain = "monitor-dev.runsheet.events" }
    uptime  = { name = "Runsheet Uptime (Kuma) — dev", domain = "uptime-dev.runsheet.events" }
  }
}
