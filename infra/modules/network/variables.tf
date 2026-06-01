variable "project_id" {
  type        = string
  description = "GCP project (dev or prd) that owns the VPC and private service access range."
}

variable "region" {
  type        = string
  description = "Region for the subnet."
  default     = "europe-west4"
}

variable "network_name" {
  type        = string
  description = "Name of the VPC network."
}

variable "routing_mode" {
  type        = string
  description = "VPC dynamic routing mode."
  default     = "REGIONAL"
}

variable "subnet_name" {
  type        = string
  description = "Name of the regional subnet. Created for later Cloud Run Direct VPC egress; Cloud SQL private IP itself does not use a subnet."
}

variable "subnet_cidr" {
  type        = string
  description = "Primary CIDR for the regional subnet."
  default     = "10.20.0.0/24"
}

variable "subnet_private_google_access" {
  type        = bool
  description = "Allow VMs/services in the subnet to reach Google APIs over private IP."
  default     = true
}

variable "psa_range_name" {
  type        = string
  description = "Name of the allocated IP range for Private Service Access (used by Cloud SQL private IP)."
  default     = "google-managed-services"
}

variable "psa_prefix_length" {
  type        = number
  description = "Prefix length for the PSA allocated range (e.g. 16). Larger range = more headroom for Google managed services."
  default     = 16
}

variable "psa_address" {
  type        = string
  description = "Optional explicit start address for the PSA range. Null lets GCP auto-allocate a non-overlapping range of psa_prefix_length."
  default     = null
}
