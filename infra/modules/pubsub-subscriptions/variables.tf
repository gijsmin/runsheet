variable "project_id" {
  type        = string
  description = "GCP project (dev or prd) that owns the subscriptions and the push service account."
}

variable "name_prefix" {
  type        = string
  description = "Prefix prepended to each subscription key to form the subscription name. Kept \"\" — names are project-scoped and stable across environments."
  default     = ""
}

variable "labels" {
  type        = map(string)
  description = "Common labels applied to every subscription (merged with per-subscription labels)."
  default     = {}
}

variable "subscriptions" {
  type = map(object({
    topic_id                   = string
    push_endpoint              = string
    oidc_service_account_email = string
    oidc_audience              = optional(string)
    ack_deadline_seconds       = optional(number, 30)
    dead_letter_topic_id       = optional(string)
    max_delivery_attempts      = optional(number, 5)
    minimum_backoff            = optional(string, "10s")
    maximum_backoff            = optional(string, "600s")
    labels                     = optional(map(string), {})
  }))
  description = "Push subscriptions: subscription name => config. `topic_id` / `dead_letter_topic_id` are full topic IDs from the pubsub (topics) stack output. Each subscription delivers to `push_endpoint` (worker URL + path), authenticated by an OIDC token for `oidc_service_account_email` (the pubsub-push SA) with `oidc_audience` (the worker service URL). The module also grants the Pub/Sub service agent the IAM it needs to mint those tokens and to dead-letter."
  default     = {}
}
