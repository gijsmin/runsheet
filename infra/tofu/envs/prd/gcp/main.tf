module "vm" {
  source = "../../../modules/vm-gcp"

  name        = "run-prd"
  environment = "prd"
  role        = "app"
  region      = var.gcp_region
  zone        = var.gcp_zone
  admin_cidrs = var.admin_cidrs

  # Production is always on: no start/stop schedule.
}
