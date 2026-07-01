module "access" {
  source = "../../../../modules/cloudflare-access"

  account_id            = var.cloudflare_account_id
  allowed_emails        = ["gijsmin@gmail.com"]
  allowed_email_domains = ["runsheet.events"]

  apps = {
    logs    = { name = "Runsheet Logs (Dozzle)", domain = "logs.runsheet.events" }
    monitor = { name = "Runsheet Monitor (Beszel)", domain = "monitor.runsheet.events" }
    uptime  = { name = "Runsheet Uptime (Kuma)", domain = "uptime.runsheet.events" }
  }
}
