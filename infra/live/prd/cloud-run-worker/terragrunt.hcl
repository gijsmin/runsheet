include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/cloud-run-service"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Ordering: needs the run API enabled by project-services.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

# Direct VPC egress to reach Cloud SQL's private IP.
dependency "network" {
  config_path = "../network"

  mock_outputs = {
    network_self_link = "https://www.googleapis.com/compute/v1/projects/example-prd/global/networks/runsheet-vpc"
    subnet_self_link  = "https://www.googleapis.com/compute/v1/projects/example-prd/regions/europe-west4/subnetworks/runsheet-subnet"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

# Runtime SA (worker-runtime) + the pubsub-push member granted run.invoker on this service.
dependency "iam" {
  config_path = "../iam"

  mock_outputs = {
    emails  = { "worker-runtime" = "worker-runtime@example-prd.iam.gserviceaccount.com" }
    members = { "pubsub-push" = "serviceAccount:pubsub-push@example-prd.iam.gserviceaccount.com" }
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

# Ordering: the secret containers must exist before the service mounts them.
dependency "secrets" {
  config_path  = "../secrets"
  skip_outputs = true
}

inputs = {
  project_id   = local.env.locals.project_id
  region       = local.env.locals.region
  service_name = "${local.env.locals.env}-worker"

  # Revision-roll annotations (template-level). A changed value forces a NEW revision with the SAME
  # image so a secret-only change (secret_env mounts "latest") takes effect without a rebuild. Empty
  # unless CI exports RUNSHEET_SECRETS_REVISION / RUNSHEET_CONFIG_REVISION / RUNSHEET_DEPLOY_KIND, so
  # ordinary applies don't churn revisions. See infra/scripts/{sync-secrets,roll-cloud-run}.sh and the
  # manual roll-service.yml workflow.
  revision_annotations = { for k, v in {
    "runsheet.events/secrets-revision" = get_env("RUNSHEET_SECRETS_REVISION", "")
    "runsheet.events/config-revision"  = get_env("RUNSHEET_CONFIG_REVISION", "")
    "runsheet.events/deploy-kind"      = get_env("RUNSHEET_DEPLOY_KIND", "")
  } : k => v if v != "" }

  # `image` is supplied ONLY by CI via TF_VAR_image (a digest); never set here (ADR 0006).

  runtime_service_account_email = dependency.iam.outputs.emails["worker-runtime"]

  # Not public: only the pubsub-push SA may invoke it (OIDC Pub/Sub push). Cloud Run
  # validates the OIDC token (audience = this service URL) before the app sees the request.
  ingress               = "INGRESS_TRAFFIC_ALL"
  allow_unauthenticated = false
  invoker_members       = [dependency.iam.outputs.members["pubsub-push"]]

  # Prd interim: min 1 + cpu_idle false so the always-on loops (relay, email/billing outbox,
  # over-limit) run continuously. Drop to min 0 + cpu_idle true only AFTER the Pub/Sub-push +
  # Cloud Scheduler migration removes the drains (see cloud-run.md readiness gate).
  min_instances       = 1
  max_instances       = 3
  concurrency         = 5
  cpu_idle            = false
  deletion_protection = true
  container_port      = 3100 # the Pub/Sub push server is the single ingress port

  # The push server exposes no GET route, so probe it by TCP (startup) and skip liveness.
  startup_path  = null
  liveness_path = null

  vpc_network    = dependency.network.outputs.network_self_link
  vpc_subnetwork = dependency.network.outputs.subnet_self_link

  env = {
    NODE_ENV  = "production"
    LOG_LEVEL = "info"

    DATABASE_POOL_MAX    = "3"
    GOOGLE_CLOUD_PROJECT = local.env.locals.project_id

    # Pub/Sub push receiver = the single ingress port. Auth is enforced by Cloud Run IAM
    # (OIDC), so PUBSUB_GCP_PUSH_TOKEN is intentionally unset (the app's token check is moot).
    PUBSUB_GCP_PUSH_ENABLED = "true"
    PUBSUB_GCP_PUSH_PORT    = "3100"
    PUBSUB_GCP_PUSH_PATH    = "/internal/pubsub/gcp"

    # The separate bare-http health server (3001) is unreachable through Cloud Run's single
    # ingress port, so disable it; Cloud Run TCP-probes the push port instead.
    WORKER_HEALTH_ENABLED = "false"

    MAIL_PROVIDER = "resend"
  }

  secret_env = {
    DATABASE_URL                    = "DATABASE_URL"
    STRIPE_SECRET_KEY               = "STRIPE_SECRET_KEY"
    MAIL_OUTBOX_BODY_ENCRYPTION_KEY = "MAIL_OUTBOX_BODY_ENCRYPTION_KEY"
    RESEND_API_KEY                  = "RESEND_API_KEY"
  }
}
