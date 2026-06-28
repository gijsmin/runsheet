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

# Runtime service account.
dependency "iam" {
  config_path = "../iam"

  mock_outputs = {
    emails = { "api-runtime" = "api-runtime@example-prd.iam.gserviceaccount.com" }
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
  service_name = "api"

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

  runtime_service_account_email = dependency.iam.outputs.emails["api-runtime"]

  ingress               = "INGRESS_TRAFFIC_ALL"
  allow_unauthenticated = true # public; fronted by Cloudflare

  min_instances       = 0 # dev-stage: scale to zero (no steady traffic yet); set 1 before prod
  max_instances       = 3
  concurrency         = 40
  cpu_idle            = true
  deletion_protection = true
  container_port      = 3000
  probe_port          = 3000
  startup_path        = "/health"
  liveness_path       = "/health"

  vpc_network    = dependency.network.outputs.network_self_link
  vpc_subnetwork = dependency.network.outputs.subnet_self_link

  # Plain (non-secret) config. Domain-derived values are real; the rest are operator
  # placeholders — set real values before production use (OAuth / Stripe / R2 storage).
  env = {
    NODE_ENV  = "production" # a deployed env runs the production build + full validation
    LOG_LEVEL = "info"

    DATABASE_POOL_MAX = "5" # cap per instance (g1-small; up to max_instances)

    PUBSUB_PROVIDER      = "gcp"
    GCP_PROJECT_ID       = local.env.locals.project_id
    GOOGLE_CLOUD_PROJECT = local.env.locals.project_id

    DASHBOARD_ORIGIN          = "https://app.${local.env.locals.domain}"
    EXTERNAL_ORIGIN           = "https://external.${local.env.locals.domain}"
    MAIL_PUBLIC_API_ORIGIN    = "https://api.${local.env.locals.domain}"
    GOOGLE_OAUTH_REDIRECT_URI = "https://api.${local.env.locals.domain}/auth/oauth/google/callback"
    GOOGLE_CLIENT_ID          = "261896177389-8phmaojkoadqtlkb295hqd9jvbb46a9u.apps.googleusercontent.com" # operator: set real value

    S3_REGION           = "auto"
    S3_FORCE_PATH_STYLE = "true"
    S3_ENDPOINT         = "https://1bfee1daa398cd0d6f9a8f09ed4e4de5.r2.cloudflarestorage.com" # operator: set real value
    S3_BUCKET           = "runsheet-prd"

    MAIL_FROM_ADDRESS = "info@runsheet.events"
    MAIL_FROM_NAME    = "Runsheet"

    STRIPE_PRICE_PRO_MONTHLY   = "price_1TZFMU31NceHtDbxlz1ejTwc" # operator: set real Stripe price IDs
    STRIPE_PRICE_PRO_YEARLY    = "price_1TZFOP31NceHtDbxtM0JLm81"
    STRIPE_PRICE_SCALE_MONTHLY = "price_1TZFPo31NceHtDbxmdkM0FL4"
    STRIPE_PRICE_SCALE_YEARLY  = "price_1TZFNg31NceHtDbxsPdIpaOM"
  }

  # Secret-backed env. The Secret Manager container id == the env var name (1:1); payloads
  # are SOPS-synced. Readability of each is granted to api-runtime by the secrets stack.
  secret_env = {
    DATABASE_URL                     = "DATABASE_URL"
    TOKEN_SECRET                     = "TOKEN_SECRET"
    EMAIL_CHANGE_CANCEL_TOKEN_SECRET = "EMAIL_CHANGE_CANCEL_TOKEN_SECRET"
    GOOGLE_CLIENT_SECRET             = "GOOGLE_CLIENT_SECRET"
    STRIPE_SECRET_KEY                = "STRIPE_SECRET_KEY"
    STRIPE_WEBHOOK_SECRET            = "STRIPE_WEBHOOK_SECRET"
    MAIL_RECIPIENT_HASH_SECRET       = "MAIL_RECIPIENT_HASH_SECRET"
    MAIL_INTERNAL_HMAC_SECRET        = "MAIL_INTERNAL_HMAC_SECRET"
    MAIL_OUTBOX_BODY_ENCRYPTION_KEY  = "MAIL_OUTBOX_BODY_ENCRYPTION_KEY"
    S3_ACCESS_KEY_ID                 = "S3_ACCESS_KEY_ID"
    S3_SECRET_ACCESS_KEY             = "S3_SECRET_ACCESS_KEY"
  }
}
