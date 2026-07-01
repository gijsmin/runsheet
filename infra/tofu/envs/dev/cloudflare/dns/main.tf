locals {
  web_pages_subdomain       = "${var.web_pages_project_name}.pages.dev"
  dashboard_pages_subdomain = "${var.dashboard_pages_project_name}.pages.dev"
  external_pages_subdomain  = "${var.external_pages_project_name}.pages.dev"

  tool_records = var.vm_ip == "" ? {} : {
    tools_logs    = { name = "logs-dev.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_monitor = { name = "monitor-dev.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_uptime  = { name = "uptime-dev.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_status  = { name = "status-dev.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
  }
}

module "dns" {
  source = "../../../../modules/cloudflare-dns"

  zone_id             = var.cloudflare_zone_id
  domain              = var.domain
  enable_www_redirect = false

  records = merge({
    apex = {
      name    = var.domain
      content = local.web_pages_subdomain
      proxied = true
    }
    app = {
      name    = "app.${var.domain}"
      content = local.dashboard_pages_subdomain
      proxied = true
    }
    external = {
      name    = "external.${var.domain}"
      content = local.external_pages_subdomain
      proxied = true
    }
    www = {
      name    = "www.${var.domain}"
      content = local.web_pages_subdomain
      proxied = true
    }
  }, local.tool_records)
}
