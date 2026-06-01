include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/pubsub"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Ordering only: needs the pubsub API enabled by project-services.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

# api-runtime SA, granted pubsub.publisher on the topics. mock_outputs let validate/plan
# run before iam applies.
dependency "iam" {
  config_path = "../iam"

  mock_outputs = {
    members = {
      "api-runtime" = "serviceAccount:api-runtime@example-dev.iam.gserviceaccount.com"
    }
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

inputs = {
  project_id = local.env.locals.project_id

  # Bare CHANNEL names, stable across projects (runsheet-dev / runsheet-prd are separate GCP projects).
  # There is one GCP topic per coarse channel; the @runsheet/pubsub publisher targets the
  # channel and the event name rides in the envelope. Keep in sync with the PubSubChannel enum
  # in packages/pubsub/src/constants.ts (the registry↔Terraform guard enforces this).
  name_prefix = ""

  labels = {
    managed_by = "terraform"
    env        = local.env.locals.env
  }

  # The coarse channels + a single shared dead-letter topic for the push subscriptions.
  topics = {
    "email"            = {}
    "analytics"        = {}
    "contact-form"     = {}
    "workspace-events" = {}
    "dead-letter"      = {}
  }

  # The api publishes domain events through @runsheet/pubsub.
  publisher_members = [dependency.iam.outputs.members["api-runtime"]]
}
