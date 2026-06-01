include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/project-services"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

inputs = {
  project_id = local.env.locals.project_id

  # Foundation APIs. Enabling an API does NOT create a resource.
  #   Phase 2A: serviceusage, cloudresourcemanager, iam, secretmanager.
  #   Phase 2B added: compute, servicenetworking, sqladmin (VPC + Private Service Access + Cloud SQL).
  #   Phase 2C added: pubsub (Pub/Sub topics).
  #   Phase 3 added: run (Cloud Run), logging (runtime logs), iamcredentials (Pub/Sub OIDC token minting).
  # Later phases uncomment their own APIs here:
  #   "monitoring.googleapis.com",        # Monitoring       (later)
  services = [
    "serviceusage.googleapis.com",
    "cloudresourcemanager.googleapis.com",
    "iam.googleapis.com",
    "secretmanager.googleapis.com",
    "compute.googleapis.com",
    "servicenetworking.googleapis.com",
    "sqladmin.googleapis.com",
    "pubsub.googleapis.com",
    "run.googleapis.com",
    "logging.googleapis.com",
    "iamcredentials.googleapis.com",
  ]
}
