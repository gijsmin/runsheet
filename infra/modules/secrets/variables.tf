variable "project_id" {
  type        = string
  description = "GCP project (dev or prd) that owns the Secret Manager containers."
}

variable "secrets" {
  type = map(object({
    accessor_members = optional(list(string), [])
    labels           = optional(map(string), {})
  }))
  description = "Map of secret_id => { accessor_members, labels }. Creates the secret CONTAINER only (no versions/payloads) and grants roles/secretmanager.secretAccessor on that secret to each accessor member."
}

variable "replication_locations" {
  type        = list(string)
  description = "User-managed replication locations for EU data residency (e.g. [\"europe-west4\"]). An empty list uses automatic (Google-managed) replication instead."
  default     = ["europe-west4"]
}
