variable "project_id" {
  type        = string
  description = "Shared GCP project that owns the Artifact Registry repository."
}

variable "location" {
  type        = string
  description = "Artifact Registry location (region), e.g. europe-west4."
  default     = "europe-west4"
}

variable "repository_id" {
  type        = string
  description = "Repository ID. Image paths become <location>-docker.pkg.dev/<project>/<repository_id>/<service>."
  default     = "runsheet"
}

variable "description" {
  type        = string
  description = "Human-readable repository description."
  default     = "Runsheet container images."
}

variable "format" {
  type        = string
  description = "Artifact Registry format. Use DOCKER for container images."
  default     = "DOCKER"
}

variable "immutable_tags" {
  type        = bool
  description = "Reject re-pushing an existing tag. Keep false because we deploy by digest; enable only if you ever deploy by version tag directly."
  default     = false
}

variable "writer_members" {
  type        = list(string)
  description = "Members granted repo-scoped roles/artifactregistry.writer (e.g. the CI deploy SA that pushes images)."
  default     = []
}

variable "reader_members" {
  type        = list(string)
  description = "Members granted repo-scoped roles/artifactregistry.reader (e.g. dev/prd Cloud Run service agents that pull images)."
  default     = []
}
