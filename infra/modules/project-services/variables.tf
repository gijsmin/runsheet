variable "project_id" {
  type        = string
  description = "GCP project ID on which to enable the service APIs."
}

variable "services" {
  type        = list(string)
  description = "List of Google service API names to enable (e.g. \"artifactregistry.googleapis.com\")."
}

variable "disable_services_on_destroy" {
  type        = bool
  description = "Disable the API when this resource is destroyed. Keep false so destroying this stack does not break other stacks that rely on the same APIs."
  default     = false
}

variable "disable_dependent_services" {
  type        = bool
  description = "When disabling a service, also disable services that depend on it. Keep false to avoid surprising cascades."
  default     = false
}
