module "access" {
  source = "../../../../modules/cloudflare-access"

  account_id            = var.cloudflare_account_id
  allowed_emails        = ["gijsmin@gmail.com"]
  allowed_email_domains = ["runsheet.events"]

  apps = {
    logs    = { name = "Runsheet Logs (Dozzle) - dev", domain = "logs-dev.runsheet.events" }
    monitor = { name = "Runsheet Monitor (Beszel) - dev", domain = "monitor-dev.runsheet.events" }
    uptime  = { name = "Runsheet Uptime (Kuma) - dev", domain = "uptime-dev.runsheet.events" }
  }
}
