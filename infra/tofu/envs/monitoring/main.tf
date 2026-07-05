locals {
  ingestion_hostname = "otel.${var.domain}"
  ui_hostname        = "monitoring.${var.domain}"
}

module "monitoring" {
  source = "../../modules/vm-gcp"

  name                     = var.name
  environment              = var.environment
  role                     = var.role
  region                   = var.gcp_region
  zone                     = var.gcp_zone
  machine_type             = var.machine_type
  network                  = var.network
  subnetwork               = var.subnetwork
  admin_cidrs              = var.admin_cidrs
  https_cidrs              = var.https_cidrs
  boot_disk_size_gb        = var.boot_disk_size_gb
  data_disk_size_gb        = var.data_disk_size_gb
  data_disk_device_name    = "${var.name}-data"
  enable_snapshot_schedule = var.enable_snapshot_schedule
  snapshot_retention_days  = var.snapshot_retention_days

  # App VMs (run-dev / run-prd) ship telemetry to the gateway over the private VPC on 4319,
  # avoiding the public otel.runsheet.events Cloudflare round-trip. Tag-scoped; run-prd is
  # listed ahead of time so no change is needed when prd lands.
  internal_ingest_source_tags = ["run-dev", "run-prd"]
}

module "dns" {
  source = "../../modules/cloudflare-dns"

  zone_id             = var.cloudflare_zone_id
  domain              = var.domain
  enable_www_redirect = false

  records = {
    monitoring = { name = local.ui_hostname, type = "A", content = module.monitoring.static_ip, proxied = true }
    otel       = { name = local.ingestion_hostname, type = "A", content = module.monitoring.static_ip, proxied = true }
  }
}

module "access" {
  source = "../../modules/cloudflare-access"

  account_id            = var.cloudflare_account_id
  allowed_emails        = ["gijsmin@gmail.com"]
  allowed_email_domains = ["runsheet.events"]

  apps = {
    monitoring = { name = "Runsheet Monitoring (Grafana)", domain = local.ui_hostname }
  }
}
