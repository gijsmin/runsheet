module "access" {
  source = "../../../../modules/cloudflare-access"

  account_id            = var.cloudflare_account_id
  allowed_emails        = ["gijsmin@gmail.com"]
  allowed_email_domains = ["runsheet.events"]

  apps = {
    monitoring = { name = "Runsheet Monitoring (SigNoz)", domain = "monitoring.${var.domain}" }
  }
}
