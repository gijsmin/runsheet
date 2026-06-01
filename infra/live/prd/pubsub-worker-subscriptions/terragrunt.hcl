include "root" {
  path = find_in_parent_folders("root.hcl")
}

terraform {
  source = "../../../modules/pubsub-subscriptions"
}

locals {
  env = read_terragrunt_config(find_in_parent_folders("env.hcl"))
}

# Topics + the shared dead-letter topic (source for topic IDs).
dependency "pubsub" {
  config_path = "../pubsub"

  mock_outputs = {
    topic_ids = {
      "workspace-events" = "projects/example-prd/topics/workspace-events"
      "email"            = "projects/example-prd/topics/email"
      "dead-letter"      = "projects/example-prd/topics/dead-letter"
    }
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

# The pubsub-push SA whose OIDC identity Pub/Sub uses to call the worker.
dependency "iam" {
  config_path = "../iam"

  mock_outputs = {
    emails = { "pubsub-push" = "pubsub-push@example-prd.iam.gserviceaccount.com" }
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

# The worker service URL (push endpoint host + OIDC audience). This dependency is what makes
# subscriptions a SEPARATE stack — it must run after the worker exists (no topics↔worker cycle).
dependency "cloud_run_worker" {
  config_path = "../cloud-run-worker"

  mock_outputs = {
    uri = "https://dev-worker-example.a.run.app"
  }
  mock_outputs_allowed_terraform_commands = ["validate", "plan"]
}

inputs = {
  project_id = local.env.locals.project_id

  labels = {
    managed_by = "terraform"
    env        = local.env.locals.env
  }

  # One push subscription per CHANNEL that carries a handled event today.
  # `workspace-events` carries workspace.member.invited.v1, attendee.invite.requested.v1, and
  # billing.action.requested.v1; `email` carries email.send.requested.v1 (the email outbox
  # trigger). The worker dispatches per-event from the envelope. The registry↔Terraform guard
  # enforces this. All subscriptions dead-letter to the shared `dead-letter` topic.
  subscriptions = {
    "workspace-events-worker-push" = {
      topic_id                   = dependency.pubsub.outputs.topic_ids["workspace-events"]
      push_endpoint              = "${dependency.cloud_run_worker.outputs.uri}/internal/pubsub/gcp"
      oidc_service_account_email = dependency.iam.outputs.emails["pubsub-push"]
      oidc_audience              = dependency.cloud_run_worker.outputs.uri
      dead_letter_topic_id       = dependency.pubsub.outputs.topic_ids["dead-letter"]
    }
    "email-worker-push" = {
      topic_id                   = dependency.pubsub.outputs.topic_ids["email"]
      push_endpoint              = "${dependency.cloud_run_worker.outputs.uri}/internal/pubsub/gcp"
      oidc_service_account_email = dependency.iam.outputs.emails["pubsub-push"]
      oidc_audience              = dependency.cloud_run_worker.outputs.uri
      dead_letter_topic_id       = dependency.pubsub.outputs.topic_ids["dead-letter"]
    }
  }
}
