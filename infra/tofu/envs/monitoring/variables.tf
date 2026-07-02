variable "gcp_project_id" {
  type = string
}

variable "gcp_region" {
  type = string
}

variable "gcp_zone" {
  type = string
}

variable "cloudflare_account_id" {
  type = string
}

variable "cloudflare_zone_id" {
  type = string
}

variable "domain" {
  type = string
}

variable "name" {
  type = string
}

variable "environment" {
  type = string
}

variable "role" {
  type = string
}

variable "machine_type" {
  type = string
}

variable "network" {
  type = string
}

variable "subnetwork" {
  type    = string
  default = ""
}

variable "admin_cidrs" {
  type = list(string)
}

variable "https_cidrs" {
  type = list(string)
}

variable "boot_disk_size_gb" {
  type = number
}

variable "data_disk_size_gb" {
  type = number
}

variable "enable_snapshot_schedule" {
  type = bool
}

variable "snapshot_retention_days" {
  type = number
}
