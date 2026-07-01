variable "account_id" {
  type        = string
  description = "Cloudflare account ID that owns the R2 bucket."
}

variable "bucket_name" {
  type        = string
  description = "R2 bucket name (e.g. runsheet-dev). One bucket per environment."
}

variable "jurisdiction" {
  type        = string
  description = "Data-residency jurisdiction: \"default\", \"eu\", or \"fedramp\". Use \"eu\" for EU residency."
  default     = "eu"
}

variable "location" {
  type        = string
  description = "Best-effort physical location hint (apac|eeur|enam|weur|wnam|oc). Honored only at first creation."
  default     = "weur"
}

variable "storage_class" {
  type        = string
  description = "Default storage class: \"Standard\" or \"InfrequentAccess\"."
  default     = "Standard"
}

variable "custom_domain" {
  type        = string
  description = "Public custom domain to serve the bucket at (e.g. files.runsheet.events). Empty disables the public domain."
  default     = ""
}

variable "zone_id" {
  type        = string
  description = "Cloudflare zone ID for custom_domain (required when custom_domain is set)."
  default     = ""
}
