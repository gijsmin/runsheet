include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloud-sql"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Ordering only: needs the sqladmin API enabled by project-services.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

# Real dependency: private IP requires the VPC + PSA + service networking connection
# created by the network stack. mock_outputs let validate/plan run before network applies.
dependency "network" {
  config_path = "../network"

  mock_outputs = {
    network_self_link = "https://www.googleapis.com/compute/v1/projects/example-prd/global/networks/runsheet-vpc"
    psa_range_name    = "google-managed-services-ado"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

inputs = {
  project_id = local.env.locals.project_id
  region     = local.env.locals.region

  instance_name      = "runsheet-db"
  private_network    = dependency.network.outputs.network_self_link
  allocated_ip_range = dependency.network.outputs.psa_range_name

  # Dev-stage prd (cost): f1-micro like dev; backups + PITR + delete-protection kept.
  # Raise to db-g1-small (or dedicated + REGIONAL HA) before production traffic.
  database_version               = "POSTGRES_18"
  tier                           = "db-f1-micro"
  disk_size_gb                   = 10
  disk_type                      = "PD_SSD"
  availability_type              = "ZONAL"
  disk_autoresize                = true
  backup_enabled                 = true
  point_in_time_recovery_enabled = true
  deletion_protection            = true

  # Public IP (with NO authorized networks) so CI migrations can reach the instance via the
  # Cloud SQL Auth Proxy; runtime uses the private IP through Cloud Run Direct VPC egress.
  # ssl_mode left at the provider default so the app's private-IP connection is unaffected.
  public_ip_enabled = true

  app_database_name = "runsheet"
}
