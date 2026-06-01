variable "project_id" {
  type        = string
  description = "GCP project (dev or prd) that owns the Pub/Sub topics."
}

variable "name_prefix" {
  type        = string
  description = "Prefix prepended to each topic key to form the GCP topic name (e.g. \"runsheet-\")."
  default     = ""
}

variable "labels" {
  type        = map(string)
  description = "Common labels applied to every topic (merged with per-topic labels)."
  default     = {}
}

variable "topics" {
  type = map(object({
    labels = optional(map(string), {})
  }))
  description = "Map of logical topic key => { labels }. The GCP topic name is name_prefix + key. Push subscriptions are created by the separate pubsub-subscriptions module."
}

variable "publisher_members" {
  type        = list(string)
  description = "IAM members granted roles/pubsub.publisher on EVERY topic (e.g. the api-runtime SA, the sole publisher). Empty by default."
  default     = []
}
