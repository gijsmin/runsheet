variable "project_id" {
  type        = string
  description = "GCP project (dev or prd) that owns the Cloud SQL instance."
}

variable "region" {
  type        = string
  description = "Region for the instance."
  default     = "europe-west4"
}

variable "instance_name" {
  type        = string
  description = "Cloud SQL instance name. Note: a deleted instance name cannot be reused for up to ~1 week."
}

variable "database_version" {
  type        = string
  description = "Postgres engine version (e.g. POSTGRES_18, POSTGRES_17, POSTGRES_16)."
  default     = "POSTGRES_18"
}

variable "tier" {
  type        = string
  description = "Machine tier. Dev default is shared-core db-f1-micro."
  default     = "db-f1-micro"
}

variable "edition" {
  type        = string
  description = "Cloud SQL edition. Shared-core tiers (db-f1-micro/db-g1-small) require ENTERPRISE; ENTERPRISE_PLUS only allows db-perf-optimized-* tiers. GCP now defaults new instances to ENTERPRISE_PLUS, so pin this explicitly."
  default     = "ENTERPRISE"
}

variable "disk_size_gb" {
  type        = number
  description = "Data disk size in GiB."
  default     = 10
}

variable "disk_type" {
  type        = string
  description = "Disk type (PD_SSD or PD_HDD)."
  default     = "PD_SSD"
}

variable "disk_autoresize" {
  type        = bool
  description = "Allow Cloud SQL to grow storage automatically."
  default     = true
}

variable "disk_autoresize_limit" {
  type        = number
  description = "Max disk size for auto-resize in GiB. 0 = no limit."
  default     = 0
}

variable "availability_type" {
  type        = string
  description = "ZONAL (single zone, dev/beta) or REGIONAL (HA). Dev default ZONAL."
  default     = "ZONAL"
}

variable "private_network" {
  type        = string
  description = "Self link (or ID) of the VPC for private IP. From the network stack's network_self_link output."
}

variable "allocated_ip_range" {
  type        = string
  description = "Name of the PSA allocated range Cloud SQL should use. From the network stack's psa_range_name output. Null lets Cloud SQL pick any available PSA range."
  default     = null
}

variable "public_ip_enabled" {
  type        = bool
  description = "Enable a public IPv4 on the instance. Used ONLY for the Cloud SQL Auth Proxy migration path from CI; with no authorized_networks declared, only the proxy (IAM-gated via roles/cloudsql.client) can connect — never a direct internet client. Runtime traffic always uses the private IP via Direct VPC egress. Dev/prd enable it for migrations."
  default     = false
}

variable "ssl_mode" {
  type        = string
  description = "Optional ip_configuration.ssl_mode (ALLOW_UNENCRYPTED_AND_ENCRYPTED | ENCRYPTED_ONLY | TRUSTED_CLIENT_CERTIFICATE_REQUIRED). Null = provider default. Keep null until the app's private-IP connection is SSL-configured: ENCRYPTED_ONLY would otherwise break runtime DB access. The Auth Proxy is encrypted regardless."
  default     = null

  validation {
    condition     = var.ssl_mode == null || contains(["ALLOW_UNENCRYPTED_AND_ENCRYPTED", "ENCRYPTED_ONLY", "TRUSTED_CLIENT_CERTIFICATE_REQUIRED"], var.ssl_mode)
    error_message = "ssl_mode must be null or one of ALLOW_UNENCRYPTED_AND_ENCRYPTED, ENCRYPTED_ONLY, TRUSTED_CLIENT_CERTIFICATE_REQUIRED."
  }
}

variable "deletion_protection" {
  type        = bool
  description = "Protect the instance from deletion (both Terraform-level and GCP-level). Dev default false; set true for prd."
  default     = false
}

variable "backup_enabled" {
  type        = bool
  description = "Enable automated backups. Dev default false (disposable data)."
  default     = false
}

variable "point_in_time_recovery_enabled" {
  type        = bool
  description = "Enable PITR (Postgres). Requires backup_enabled = true. Dev default false."
  default     = false
}

variable "app_database_name" {
  type        = string
  description = "Name of the application database to create on the instance."
  default     = "runsheet"
}

variable "database_flags" {
  type = list(object({
    name  = string
    value = string
  }))
  description = "Optional Postgres database flags."
  default     = []
}
