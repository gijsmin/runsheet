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

  # PRIVATE admin tools only — the public status page (status.runsheet.events) gets NO Access app.
  # Single-level hosts on the apex → free Universal SSL covers them, so no ACM/Total TLS.
  apps = {
    logs    = { name = "Runsheet Logs (Dozzle)", domain = "logs.runsheet.events" }
    monitor = { name = "Runsheet Monitor (Beszel)", domain = "monitor.runsheet.events" }
    uptime  = { name = "Runsheet Uptime (Kuma)", domain = "uptime.runsheet.events" }
  }
}
