include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/service-accounts"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Ordering only (for run --all): SAs need the IAM API enabled by project-services.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

inputs = {
  project_id = local.env.locals.project_id

  # Identities only. Resource-scoped roles are granted by the stacks that own the resources:
  #   - secret access            -> dev/secrets (this phase)
  #   - Cloud SQL client         -> dev/cloud-sql (later)
  #   - Pub/Sub publisher (api)  -> dev/pubsub (later)
  #   - run.invoker (pubsub-push)-> dev/cloud-run-worker (later), on the worker service ONLY
  service_accounts = {
    "api-runtime" = {
      display_name = "Runsheet api runtime (${local.env.locals.env})"
      description  = "Runtime SA for the api Cloud Run service. Reads its secrets; later: Cloud SQL client + Pub/Sub publisher."
    }
    "worker-runtime" = {
      display_name = "Runsheet worker runtime (${local.env.locals.env})"
      description  = "Runtime SA for the worker service. Reads its secrets; later: Cloud SQL client. Processes Pub/Sub push (no Subscriber role)."
    }
    "pubsub-push" = {
      display_name = "Runsheet Pub/Sub push (${local.env.locals.env})"
      description  = "Identity Pub/Sub uses to push to the worker. Later granted roles/run.invoker on the worker service ONLY."
    }
  }
}
