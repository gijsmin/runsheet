include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/network"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Ordering only: needs compute + servicenetworking APIs enabled by project-services.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

inputs = {
  project_id = local.env.locals.project_id
  region     = local.env.locals.region

  network_name = "runsheet-vpc"
  subnet_name  = "runsheet-subnet"
  subnet_cidr  = "10.20.0.0/24"

  psa_range_name    = "google-managed-services-ado"
  psa_prefix_length = 16
}
