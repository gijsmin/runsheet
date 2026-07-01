locals {
  web_pages_subdomain       = "${var.web_pages_project_name}.pages.dev"
  dashboard_pages_subdomain = "${var.dashboard_pages_project_name}.pages.dev"
  external_pages_subdomain  = "${var.external_pages_project_name}.pages.dev"

  tool_records = var.vm_ip == "" ? {} : {
    tools_logs    = { name = "logs.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_monitor = { name = "monitor.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_uptime  = { name = "uptime.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
    tools_status  = { name = "status.runsheet.events", type = "A", content = var.vm_ip, proxied = true }
  }
}

module "dns" {
  source = "../../../../modules/cloudflare-dns"

  zone_id               = var.cloudflare_zone_id
  domain                = var.domain
  enable_www_redirect   = true
  apex_managed_by_pages = true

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
