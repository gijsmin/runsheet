variable "project_id" {
  type        = string
  description = "GCP project that hosts the Cloud Run service to map."
}

variable "region" {
  type        = string
  description = "Cloud Run region of the service (must support domain mappings, e.g. europe-west4)."
}

variable "service_name" {
  type        = string
  description = "Name of the EXISTING Cloud Run service to map (e.g. dev-api). Owned elsewhere (deploy.yml)."
}

variable "domain" {
  type        = string
  description = "Custom domain to map to the service (e.g. api.dev.runsheet.events)."
}

variable "zone_id" {
  type        = string
  description = "Cloudflare zone ID for the domain, where the required DNS record is created."
}

variable "labels" {
  type        = map(string)
  description = "Optional labels for the domain mapping metadata."
  default     = {}
}
