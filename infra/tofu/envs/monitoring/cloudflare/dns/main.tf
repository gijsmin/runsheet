locals {
  monitoring_records = var.monitoring_static_ip == "" ? {} : {
    monitoring = { name = "monitoring.${var.domain}", type = "A", content = var.monitoring_static_ip, proxied = true }
    otel       = { name = "otel.${var.domain}", type = "A", content = var.monitoring_static_ip, proxied = true }
  }
}

module "dns" {
  source = "../../../../modules/cloudflare-dns"

  zone_id             = var.cloudflare_zone_id
  domain              = var.domain
  enable_www_redirect = false

  records = local.monitoring_records
}
