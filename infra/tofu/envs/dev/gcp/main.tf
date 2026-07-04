module "vm" {
  source = "../../../modules/vm-gcp"

  name        = "run-dev"
  environment = "dev"
  role        = "app"
  region      = var.gcp_region
  zone        = var.gcp_zone
  admin_cidrs = var.admin_cidrs

  # Dev auto-starts 09:00 and stops 22:00 Europe/Amsterdam (module schedule defaults).
  enable_instance_schedule = true
}
