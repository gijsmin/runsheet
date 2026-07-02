module "monitoring" {
  source = "../../../modules/vm-gcp"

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
  enable_snapshot_schedule = var.enable_snapshot_schedule
  snapshot_retention_days  = var.snapshot_retention_days
}
