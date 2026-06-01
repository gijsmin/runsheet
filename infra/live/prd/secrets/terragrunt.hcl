include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/secrets"
}

# Ordering only: needs the Secret Manager API enabled.
dependency "project_services" {
  config_path  = "../project-services"
  skip_outputs = true
}

# Runtime SA members come from the iam stack. mock_outputs let `validate`/`plan`
# run before iam is applied; real applies use the actual outputs.
dependency "iam" {
  config_path = "../iam"

  mock_outputs = {
    members = {
      "api-runtime"    = "serviceAccount:api-runtime@example-prd.iam.gserviceaccount.com"
      "web-runtime"    = "serviceAccount:web-runtime@example-prd.iam.gserviceaccount.com"
      "worker-runtime" = "serviceAccount:worker-runtime@example-prd.iam.gserviceaccount.com"
      "pubsub-push"    = "serviceAccount:pubsub-push@example-prd.iam.gserviceaccount.com"
    }
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))

  # NOTE: dependency.* outputs cannot be referenced from a `locals` block in current
  # Terragrunt — they're resolved in `inputs` below (dependency.iam.outputs.members).

  # secret_id => runtime SA keys that may READ it. Least privilege per iam.md §2.
  # Names match the apps' real production env vars (apps/{api,worker}/src/.../config). The
  # secret id IS the env var name, so the Cloud Run stacks mount each 1:1. Non-sensitive
  # config (S3_ENDPOINT/S3_BUCKET, STRIPE_PRICE_*, GOOGLE_CLIENT_ID, origins) is set as plain
  # Cloud Run env, not stored here. Object storage uses the S3 SDK against R2, so the
  # credentials live under S3_* names. (web is static Cloudflare Pages → reads no secrets.)
  secret_access = {
    "DATABASE_URL"                     = ["api-runtime", "worker-runtime"] # web never connects to the DB
    "TOKEN_SECRET"                     = ["api-runtime"]                   # auth/session token signing
    "EMAIL_CHANGE_CANCEL_TOKEN_SECRET" = ["api-runtime"]
    "GOOGLE_CLIENT_SECRET"             = ["api-runtime"]                   # Google OAuth
    "STRIPE_SECRET_KEY"                = ["api-runtime", "worker-runtime"] # api request/webhook, worker billing outbox
    "STRIPE_WEBHOOK_SECRET"            = ["api-runtime"]
    "MAIL_RECIPIENT_HASH_SECRET"       = ["api-runtime"]
    "MAIL_INTERNAL_HMAC_SECRET"        = ["api-runtime"]
    "MAIL_OUTBOX_BODY_ENCRYPTION_KEY"  = ["api-runtime", "worker-runtime"] # api writes outbox bodies, worker drains
    "RESEND_API_KEY"                   = ["worker-runtime"]                # worker sends email via Resend
    "S3_ACCESS_KEY_ID"                 = ["api-runtime"]                   # R2 credentials (S3-compatible)
    "S3_SECRET_ACCESS_KEY"             = ["api-runtime"]
  }
}

inputs = {
  project_id = local.env.locals.project_id

  # EU data residency for secret material.
  replication_locations = ["europe-west4"]

  # Containers only — no versions/payloads. accessor_members resolved from the iam stack.
  secrets = {
    for sid, keys in local.secret_access : sid => {
      accessor_members = [for k in keys : dependency.iam.outputs.members[k]]
      labels           = { managed_by = "terraform", payload = "sops-synced" }
    }
  }
}
