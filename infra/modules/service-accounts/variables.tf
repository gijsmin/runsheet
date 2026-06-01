variable "project_id" {
  type        = string
  description = "GCP project (dev or prd runtime project) that owns the service accounts."
}

variable "service_accounts" {
  type = map(object({
    display_name = string
    description  = optional(string, "")
  }))
  description = "Map of account_id => { display_name, description }. One runtime service account per service. This module only creates the identities; resource-scoped role grants live in the stacks that own those resources."
}
