variable "environment" {
  type = string
}

variable "cloudflare_zone_id" {
  type = string
}

variable "domain" {
  type = string
}

variable "monitoring_static_ip" {
  type        = string
  description = "Static IP output from the monitoring GCP stack. Empty creates no DNS records."
}
