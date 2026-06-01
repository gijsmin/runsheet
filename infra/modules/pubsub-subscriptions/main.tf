# Pub/Sub PUSH subscriptions to the worker Cloud Run service, with OIDC auth and a
# dead-letter policy. Kept SEPARATE from the `pubsub` (topics) module so the stack that
# uses this can depend on the worker's URL without creating a topics↔worker cycle: topics
# are created early; these subscriptions run only after the worker exists (ADR 0008).
#
# Source + dead-letter topic IDs arrive as inputs from the pubsub (topics) stack output.

data "google_project" "this" {
  project_id = var.project_id
}

locals {
  # Every push subscription here authenticates via an OIDC token minted for its push SA.
  oidc_service_accounts = toset([for s in var.subscriptions : s.oidc_service_account_email])

  # Pub/Sub's per-project service agent: it delivers dead-letter messages and mints the OIDC tokens.
  pubsub_service_agent = "serviceAccount:service-${data.google_project.this.number}@gcp-sa-pubsub.iam.gserviceaccount.com"

  # Subscriptions that dead-letter (the service agent must be granted on their DLQ topic + sub).
  dlq_subscriptions = { for k, s in var.subscriptions : k => s if s.dead_letter_topic_id != null }
}

resource "google_pubsub_subscription" "push" {
  for_each = var.subscriptions

  project = var.project_id
  name    = "${var.name_prefix}${each.key}"
  topic   = each.value.topic_id
  labels  = merge(var.labels, each.value.labels)

  ack_deadline_seconds = each.value.ack_deadline_seconds

  push_config {
    push_endpoint = each.value.push_endpoint

    # OIDC: Cloud Run validates the token (audience = worker URL) and the pubsub-push SA's
    # roles/run.invoker BEFORE the request reaches the app — platform-enforced auth.
    oidc_token {
      service_account_email = each.value.oidc_service_account_email
      audience              = each.value.oidc_audience
    }
  }

  retry_policy {
    minimum_backoff = each.value.minimum_backoff
    maximum_backoff = each.value.maximum_backoff
  }

  dynamic "dead_letter_policy" {
    for_each = each.value.dead_letter_topic_id == null ? [] : [1]
    content {
      dead_letter_topic     = each.value.dead_letter_topic_id
      max_delivery_attempts = each.value.max_delivery_attempts
    }
  }
}

# Pub/Sub must be allowed to mint OIDC tokens as each push SA (one grant per distinct SA).
resource "google_service_account_iam_member" "token_creator" {
  for_each = local.oidc_service_accounts

  service_account_id = "projects/${var.project_id}/serviceAccounts/${each.value}"
  role               = "roles/iam.serviceAccountTokenCreator"
  member             = local.pubsub_service_agent
}

# Dead-letter delivery: the service agent must publish to the DLQ topic and read the source sub.
resource "google_pubsub_topic_iam_member" "dlq_publisher" {
  for_each = local.dlq_subscriptions

  project = var.project_id
  topic   = each.value.dead_letter_topic_id
  role    = "roles/pubsub.publisher"
  member  = local.pubsub_service_agent
}

resource "google_pubsub_subscription_iam_member" "dlq_subscriber" {
  for_each = local.dlq_subscriptions

  project      = var.project_id
  subscription = google_pubsub_subscription.push[each.key].name
  role         = "roles/pubsub.subscriber"
  member       = local.pubsub_service_agent
}
