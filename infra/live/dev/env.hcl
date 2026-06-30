# Dev environment inputs shared by all dev (Cloudflare) stacks.

locals {
  env = "dev"

  cloudflare_account_id = "1bfee1daa398cd0d6f9a8f09ed4e4de5"
  cloudflare_zone_id    = "9a07eb4d90a7e5ae6f87f5ce5a8f1409"

  domain                       = "dev.runsheet.events"
  web_pages_project_name       = "runsheet-web-dev"
  dashboard_pages_project_name = "runsheet-dashboard-dev"
  external_pages_project_name  = "runsheet-external-dev"

  # The VM that kamal-proxy runs on (api + worker + the internal tooling stack). The
  # internal-tools DNS records (logs/monitor/uptime.admin + status) are PROXIED A records to
  # this IP. Mirrors infra/hosts/dev.yml public_ip — use the Elastic IP once attached.
  vm_ip = "18.193.145.21"
}
