variable "project_id" {
  type        = string
  description = "GCP project that owns the state bucket (the shared project)."
}

variable "name" {
  type        = string
  description = "Globally-unique GCS bucket name for Terraform remote state."
}

variable "location" {
  type        = string
  description = "Bucket location (region or multi-region)."
  default     = "europe-west4"
}

variable "enable_versioning" {
  type        = bool
  description = "Enable object versioning so state history is recoverable."
  default     = true
}

variable "force_destroy" {
  type        = bool
  description = "Allow Terraform to delete a non-empty bucket. Keep false for state buckets."
  default     = false
}

variable "object_admin_members" {
  type        = list(string)
  description = "IAM members granted roles/storage.objectAdmin on this bucket (e.g. the CI deploy SA so it can read/write remote state for the dev/prd stacks)."
  default     = []
}

variable "object_viewer_members" {
  type        = list(string)
  description = "IAM members granted roles/storage.objectViewer on this bucket (e.g. the read-only CI plan SA so it can READ remote state for plans but never write it)."
  default     = []
}

variable "noncurrent_version_retention_days" {
  type        = number
  description = "If set, delete archived (noncurrent) state versions older than N days. Null keeps all versions."
  default     = null
}
